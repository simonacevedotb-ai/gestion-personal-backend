// Flujo OAuth 2.0 Authorization Code, manejado por el backend:
//
//  1. GET /api/auth/google → se crea un "state" aleatorio (se guarda su hash) y se
//     redirige a Google.
//  2. Google vuelve a /api/auth/google/callback?code=...&state=...
//     Se verifica y consume el state, se cambia el code por el perfil, se crea o
//     vincula la cuenta (una cuenta por correo) y se genera un código de un solo uso.
//  3. Se redirige a APP_REDIRECT_URL?codigo=... (el JWT NUNCA va en la URL).
//  4. La app envía POST /api/auth/oauth/token { codigo } y recibe el JWT.
import { EVENTOS } from '../../eventos/BusEventos.js';
import { ErrorNoAutorizado, ErrorOAuth } from '../../errores/errores.js';
import { Cuenta } from '../../modelos/entidades/Cuenta.js';
import { generarTokenSeguro, sha256 } from '../../utilidades/criptografia.js';
import { esquemaCodigoOAuth } from '../../validacion/esquemas.js';
import { validarObjeto } from '../../validacion/reglas.js';

const MINUTOS_STATE = 10;
const MINUTOS_CODIGO = 5;
// El token del state es base64url, así que nunca trae un punto.
export const MARCA_MOVIL = '.movil';

export class ServicioOAuth {
  #fabrica;
  #baseDatos;
  #repoCuentas;
  #repoIdentidades;
  #repoVerificaciones;
  #repoOAuth;
  #servicioSesion;
  #bus;

  constructor({
    fabricaEstrategias,
    baseDatos,
    repositorioCuentas,
    repositorioIdentidades,
    repositorioVerificaciones,
    repositorioOAuth,
    servicioSesion,
    busEventos,
  }) {
    this.#fabrica = fabricaEstrategias;
    this.#baseDatos = baseDatos;
    this.#repoCuentas = repositorioCuentas;
    this.#repoIdentidades = repositorioIdentidades;
    this.#repoVerificaciones = repositorioVerificaciones;
    this.#repoOAuth = repositorioOAuth;
    this.#servicioSesion = servicioSesion;
    this.#bus = busEventos;
  }

  // Paso 1: devuelve la URL del proveedor a la que se debe redirigir.
  // Si lo pide la app del celular, el state termina en MARCA_MOVIL para saber a dónde volver.
  async iniciar(proveedor, { movil = false } = {}) {
    const estrategia = this.#fabrica.crear(proveedor);
    const estado = generarTokenSeguro() + (movil ? MARCA_MOVIL : '');
    await this.#repoOAuth.guardarEstado({
      estadoHash: sha256(estado),
      proveedor: estrategia.nombre,
      expiraEn: new Date(Date.now() + MINUTOS_STATE * 60_000),
    });
    return estrategia.construirUrlAutorizacion(estado);
  }

  // Paso 2: procesa el regreso del proveedor y devuelve el código de un solo uso.
  async procesarCallback(proveedor, consulta) {
    const estrategia = this.#fabrica.crear(proveedor);
    const { code, state, error } = consulta ?? {};

    if (typeof state !== 'string' || state === '') {
      throw new ErrorOAuth('estado_invalido', 'La respuesta del proveedor no trae el parámetro state.');
    }
    const estadoValido = await this.#repoOAuth.consumirEstado(sha256(state), estrategia.nombre);
    if (!estadoValido) {
      throw new ErrorOAuth(
        'estado_invalido',
        'El parámetro state es inválido, ya se usó o venció. Inicie sesión de nuevo.',
      );
    }

    // La persona presionó "Cancelar" o no dio los permisos.
    if (error) {
      throw new ErrorOAuth(
        'acceso_cancelado',
        `Se canceló el inicio de sesión con ${estrategia.nombreVisible}.`,
      );
    }
    if (typeof code !== 'string' || code === '') {
      throw new ErrorOAuth('codigo_faltante', `${estrategia.nombreVisible} no devolvió el código de autorización.`);
    }

    const perfil = await estrategia.obtenerPerfil(code);
    if (!perfil.idExterno) {
      throw new ErrorOAuth('perfil_invalido', `${estrategia.nombreVisible} no entregó el identificador de la cuenta.`, 502);
    }
    if (!perfil.correo) {
      throw new ErrorOAuth(
        'correo_no_disponible',
        `${estrategia.nombreVisible} no entregó un correo electrónico. Autorice el permiso de correo o use otro método de ingreso.`,
      );
    }
    if (!perfil.correoVerificado) {
      throw new ErrorOAuth(
        'correo_no_verificado',
        `El correo de su cuenta de ${estrategia.nombreVisible} no está verificado.`,
      );
    }

    const cuenta = await this.#vincularOCrearCuenta(perfil);
    await this.#bus.publicar(EVENTOS.SESION_INICIADA, { cuenta, metodo: perfil.proveedor });

    const codigo = generarTokenSeguro();
    await this.#repoOAuth.guardarCodigo({
      codigoHash: sha256(codigo),
      cuentaId: cuenta.id,
      expiraEn: new Date(Date.now() + MINUTOS_CODIGO * 60_000),
    });
    return codigo;
  }

  // Paso 4: cambia el código de un solo uso por el JWT.
  async canjearCodigo(datos) {
    validarObjeto(esquemaCodigoOAuth, datos);
    const cuentaId = await this.#repoOAuth.consumirCodigo(sha256(datos.codigo.trim()));
    if (!cuentaId) throw new ErrorNoAutorizado('El código es inválido, ya se usó o venció');

    const cuenta = await this.#repoCuentas.buscarPorId(cuentaId);
    if (!cuenta) throw new ErrorNoAutorizado('La cuenta asociada al código ya no existe');
    return this.#servicioSesion.emitir(cuenta);
  }

  // Una cuenta por correo:
  //  - Si la identidad ya estaba vinculada, se usa esa cuenta.
  //  - Si el correo ya existe, se vincula la identidad a esa cuenta (y si no estaba
  //    verificada, se anula su contraseña y queda verificada).
  //  - Si no existe, se crea una cuenta verificada sin contraseña.
  // Todo dentro de una transacción para no duplicar cuentas.
  async #vincularOCrearCuenta(perfil) {
    return this.#baseDatos.transaccion(async (tx) => {
      const vinculada = await this.#repoIdentidades.buscarCuentaPorIdentidad(
        perfil.proveedor,
        perfil.idExterno,
        tx,
      );
      if (vinculada) return vinculada;

      let cuenta = await this.#repoCuentas.buscarPorCorreoParaActualizar(perfil.correo, tx);
      if (cuenta && !cuenta.verificado) {
        await this.#repoCuentas.verificarYAnularPassword(cuenta.id, tx);
        await this.#repoVerificaciones.anularPendientes(cuenta.id, tx);
      }
      if (!cuenta) {
        cuenta = await this.#repoCuentas.crear(
          new Cuenta({ correo: perfil.correo, nombre: perfil.nombre, verificado: true }),
          tx,
        );
      }

      await this.#repoIdentidades.crear(
        {
          cuentaId: cuenta.id,
          proveedor: perfil.proveedor,
          idExterno: perfil.idExterno,
          correo: perfil.correo,
        },
        tx,
      );
      return this.#repoCuentas.buscarPorId(cuenta.id, tx);
    });
  }
}
