// Lógica del ingreso por correo: registro, verificación, reenvío, login y perfil.
// No conoce req/res (eso es del controlador) ni escribe SQL (eso es del repositorio).
import { EVENTOS } from '../eventos/BusEventos.js';
import {
  ErrorConflicto,
  ErrorNoAutorizado,
  ErrorNoEncontrado,
  ErrorProhibido,
  ErrorServicioExterno,
  ErrorSolicitud,
} from '../errores/errores.js';
import { Cuenta } from '../modelos/entidades/Cuenta.js';
import { compararContrasena, hashearContrasena } from '../utilidades/criptografia.js';
import {
  esquemaCorreo,
  esquemaLogin,
  esquemaRegistro,
  esquemaTokenVerificacion,
  esquemaVerificarCodigo,
  normalizarCorreo,
} from '../validacion/esquemas.js';
import { validarObjeto } from '../validacion/reglas.js';

const MENSAJE_REENVIO =
  'Si el correo pertenece a una cuenta pendiente de verificación, se envió un nuevo código.';

export class ServicioAutenticacion {
  #repoCuentas;
  #repoIdentidades;
  #servicioVerificacion;
  #servicioSesion;
  #bus;
  #hashFicticio = null;

  constructor({
    repositorioCuentas,
    repositorioIdentidades,
    servicioVerificacion,
    servicioSesion,
    busEventos,
  }) {
    this.#repoCuentas = repositorioCuentas;
    this.#repoIdentidades = repositorioIdentidades;
    this.#servicioVerificacion = servicioVerificacion;
    this.#servicioSesion = servicioSesion;
    this.#bus = busEventos;
  }

  async registrar(datos) {
    validarObjeto(esquemaRegistro, datos);
    const cuenta = new Cuenta({ correo: datos.correo, nombre: datos.nombre });

    if (await this.#repoCuentas.buscarPorCorreo(cuenta.correo)) {
      throw new ErrorConflicto('Ya existe una cuenta registrada con ese correo');
    }

    cuenta.establecerPasswordHash(await hashearContrasena(datos.password));
    let creada;
    try {
      creada = await this.#repoCuentas.crear(cuenta);
    } catch (error) {
      // Dos registros simultáneos con el mismo correo: la restricción UNIQUE responde 23505.
      if (error?.code === '23505') {
        throw new ErrorConflicto('Ya existe una cuenta registrada con ese correo');
      }
      throw error;
    }

    const verificacion = await this.#servicioVerificacion.generar(creada);
    // Observer: el NotificadorCorreo envía el correo; si falla, la cuenta igual queda
    // creada y la persona puede pedir el reenvío.
    const { exitoso } = await this.#bus.publicar(EVENTOS.CUENTA_REGISTRADA, {
      cuenta: creada,
      verificacion,
      metodo: 'correo',
    });

    return {
      mensaje: exitoso
        ? `Cuenta creada. Enviamos un código de verificación a ${creada.correo} (vence en ${verificacion.minutosVigencia} minutos).`
        : 'Cuenta creada, pero no se pudo enviar el correo de verificación. Solicite el reenvío en /api/auth/reenviar-verificacion.',
      correoEnviado: exitoso,
      cuenta: creada.toJSON(),
    };
  }

  async verificarConCodigo(datos) {
    validarObjeto(esquemaVerificarCodigo, datos);
    const cuenta = await this.#repoCuentas.buscarPorCorreo(normalizarCorreo(datos.correo));
    if (cuenta?.verificado) {
      throw new ErrorSolicitud('La cuenta ya está verificada; el código ya no se puede usar.');
    }
    await this.#servicioVerificacion.verificarConCodigo(cuenta, datos.codigo.trim());
    await this.#bus.publicar(EVENTOS.CUENTA_VERIFICADA, { cuenta, metodo: 'codigo' });
    return { mensaje: 'Correo verificado. Ya puede iniciar sesión.' };
  }

  async verificarConEnlace(consulta) {
    validarObjeto(esquemaTokenVerificacion, consulta);
    const cuentaId = await this.#servicioVerificacion.verificarConEnlace(consulta.token.trim());
    const cuenta = await this.#repoCuentas.buscarPorId(cuentaId);
    await this.#bus.publicar(EVENTOS.CUENTA_VERIFICADA, { cuenta, metodo: 'enlace' });
    return { mensaje: 'Correo verificado. Ya puede iniciar sesión.' };
  }

  async reenviarVerificacion(datos) {
    validarObjeto(esquemaCorreo, datos);
    const cuenta = await this.#repoCuentas.buscarPorCorreo(normalizarCorreo(datos.correo));

    // Si no existe o ya está verificada se responde igual, para no revelar qué correos hay.
    if (!cuenta || cuenta.verificado) return { mensaje: MENSAJE_REENVIO };

    const verificacion = await this.#servicioVerificacion.generar(cuenta);
    const { exitoso } = await this.#bus.publicar(EVENTOS.VERIFICACION_REENVIADA, {
      cuenta,
      verificacion,
      metodo: 'correo',
    });
    if (!exitoso) {
      throw new ErrorServicioExterno(
        'No se pudo enviar el correo de verificación. Intente nuevamente en unos minutos.',
      );
    }
    return { mensaje: MENSAJE_REENVIO };
  }

  async iniciarSesion(datos) {
    validarObjeto(esquemaLogin, datos);
    const cuenta = await this.#repoCuentas.buscarPorCorreo(normalizarCorreo(datos.correo));

    let coincide = false;
    if (cuenta?.tienePassword()) {
      coincide = await cuenta.passwordCoincide(datos.password);
    } else {
      // Se calcula un hash igual para que la respuesta tarde lo mismo exista o no el correo.
      await compararContrasena(datos.password, await this.#obtenerHashFicticio());
    }

    // Mismo mensaje si el correo no existe o la clave está mal: no se revela cuál falló.
    if (!cuenta || !coincide) throw new ErrorNoAutorizado('Correo o contraseña incorrectos');
    if (!cuenta.verificado) {
      throw new ErrorProhibido(
        'La cuenta no ha verificado su correo. Revise su bandeja o solicite un nuevo código.',
      );
    }

    await this.#bus.publicar(EVENTOS.SESION_INICIADA, { cuenta, metodo: 'correo' });
    return this.#servicioSesion.emitir(cuenta);
  }

  async obtenerPerfil(cuentaId) {
    const cuenta = await this.#repoCuentas.buscarPorId(cuentaId);
    if (!cuenta) throw new ErrorNoEncontrado('La cuenta del token ya no existe');
    const proveedores = await this.#repoIdentidades.listarProveedoresDeCuenta(cuenta.id);
    return {
      ...cuenta.toJSON(),
      metodosIngreso: [...(cuenta.tienePassword() ? ['correo'] : []), ...proveedores],
    };
  }

  async #obtenerHashFicticio() {
    this.#hashFicticio ??= await hashearContrasena('ContrasenaFicticia123');
    return this.#hashFicticio;
  }
}
