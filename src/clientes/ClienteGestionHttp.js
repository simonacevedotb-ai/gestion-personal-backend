// Cliente HTTP hacia srv-gestion. Pide GET /api/usuarios/detalle (personas activas
// con teléfonos y perfiles en una sola respuesta) reenviando el token del usuario.
// No hay conexión a la base de datos: los datos llegan por HTTPS.
import { ErrorServicioExterno } from '../errores/errores.js';

// reintentable = vale la pena intentar de nuevo (caída, tiempo agotado, error 5xx).
function falla(mensaje, estado, reintentable, causa) {
  const error = new ErrorServicioExterno(mensaje, estado);
  error.reintentable = reintentable;
  if (causa) error.cause = causa;
  return error;
}

export class ClienteGestionHttp {
  #urlBase;
  #tiempoLimiteMs;

  constructor({ urlBase, tiempoLimiteMs }) {
    this.#urlBase = urlBase;
    this.#tiempoLimiteMs = tiempoLimiteMs;
  }

  async obtenerPersonasConDetalle(token) {
    let respuesta;
    try {
      respuesta = await fetch(`${this.#urlBase}/api/usuarios/detalle`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(this.#tiempoLimiteMs),
      });
    } catch (error) {
      const porTiempo = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      throw falla(
        porTiempo
          ? 'El servicio de gestión de personal no respondió a tiempo. Intente de nuevo en un minuto.'
          : 'No fue posible conectar con el servicio de gestión de personal.',
        503,
        true,
        error,
      );
    }

    if (respuesta.status === 401) {
      throw falla(
        'El servicio de gestión de personal rechazó el token. Verifique que JWT_SECRET sea igual en los servicios.',
        502,
        false,
      );
    }
    if (!respuesta.ok) {
      throw falla(
        `El servicio de gestión de personal respondió con un error (${respuesta.status}).`,
        502,
        respuesta.status >= 500,
      );
    }

    let datos;
    try {
      datos = await respuesta.json();
    } catch (error) {
      throw falla('El servicio de gestión de personal devolvió una respuesta que no es JSON.', 502, false, error);
    }
    if (!Array.isArray(datos)) {
      throw falla('El servicio de gestión de personal devolvió datos con un formato inesperado.', 502, false);
    }
    return datos;
  }

  // Para /salud: comprueba que srv-gestion esté despierto.
  async comprobar() {
    const respuesta = await fetch(`${this.#urlBase}/`, { signal: AbortSignal.timeout(10_000) });
    return respuesta.ok;
  }
}
