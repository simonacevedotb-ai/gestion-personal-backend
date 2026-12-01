// Reglas de la verificación de correo:
// - Código de 6 dígitos aleatorio y enlace con token aleatorio, guardados como hash.
// - Vencen a los 15 minutos (el límite del código; el enlace usa el mismo registro).
// - Un solo uso y máximo 5 intentos de código.
// - Pedir un reenvío anula la verificación anterior.
import { ErrorSolicitud } from '../errores/errores.js';
import {
  compararHashes,
  generarCodigoNumerico,
  generarSal,
  generarTokenSeguro,
  hashConSal,
  sha256,
} from '../utilidades/criptografia.js';

export const MINUTOS_VIGENCIA = 15;
export const MAXIMO_INTENTOS = 5;

export class ServicioVerificacion {
  #repositorio;
  #urlPublica;

  constructor({ repositorioVerificaciones, urlPublica }) {
    this.#repositorio = repositorioVerificaciones;
    this.#urlPublica = urlPublica;
  }

  async generar(cuenta) {
    const codigo = generarCodigoNumerico();
    const sal = generarSal();
    const token = generarTokenSeguro();
    const expiraEn = new Date(Date.now() + MINUTOS_VIGENCIA * 60_000);

    await this.#repositorio.reemplazarPendiente({
      cuentaId: cuenta.id,
      codigoHash: hashConSal(codigo, sal),
      codigoSal: sal,
      tokenHash: sha256(token),
      expiraEn,
    });

    return {
      codigo,
      enlace: `${this.#urlPublica}/api/auth/verificar?token=${encodeURIComponent(token)}`,
      expiraEn,
      minutosVigencia: MINUTOS_VIGENCIA,
    };
  }

  async verificarConCodigo(cuenta, codigo) {
    const pendiente = cuenta ? await this.#repositorio.buscarVigente(cuenta.id) : null;
    if (!pendiente) {
      throw new ErrorSolicitud('El código es inválido o ya se usó. Solicite un nuevo código.');
    }
    if (pendiente.expiraEn <= new Date()) {
      throw new ErrorSolicitud('El código venció. Solicite uno nuevo en /api/auth/reenviar-verificacion.');
    }

    // Primero se cuenta el intento (de forma atómica) y luego se compara el código.
    const intentos = await this.#repositorio.registrarIntento(pendiente.id, MAXIMO_INTENTOS);
    if (intentos === null) {
      throw new ErrorSolicitud(
        `Se superó el máximo de ${MAXIMO_INTENTOS} intentos. Solicite un nuevo código.`,
      );
    }

    if (!compararHashes(hashConSal(codigo, pendiente.codigoSal), pendiente.codigoHash)) {
      const restantes = MAXIMO_INTENTOS - intentos;
      throw new ErrorSolicitud(
        restantes > 0
          ? `El código es incorrecto. Le quedan ${restantes} intento(s).`
          : 'El código es incorrecto y se agotaron los intentos. Solicite un nuevo código.',
      );
    }

    const consumida = await this.#repositorio.consumirYVerificarCuenta(pendiente.id, cuenta.id);
    if (!consumida) throw new ErrorSolicitud('El código ya se usó o venció.');
  }

  // Devuelve el id de la cuenta verificada.
  async verificarConEnlace(token) {
    const pendiente = await this.#repositorio.buscarPorTokenHash(sha256(token));
    if (!pendiente || pendiente.usadoEn || pendiente.anuladoEn) {
      throw new ErrorSolicitud('El enlace de verificación es inválido o ya se usó.');
    }
    if (pendiente.expiraEn <= new Date()) {
      throw new ErrorSolicitud('El enlace de verificación venció. Solicite uno nuevo.');
    }
    const consumida = await this.#repositorio.consumirYVerificarCuenta(
      pendiente.id,
      pendiente.cuentaId,
    );
    if (!consumida) throw new ErrorSolicitud('El enlace de verificación ya se usó o venció.');
    return pendiente.cuentaId;
  }
}
