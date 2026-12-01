// Patrón Strategy: cada proveedor (Google, Facebook) es una estrategia con la misma
// interfaz. ServicioOAuth trabaja con cualquiera de ellas sin preguntar cuál es.
//
//   nombre                          → 'google' | 'facebook'
//   estaConfigurada()               → ¿hay client id y secret en el entorno?
//   construirUrlAutorizacion(state) → URL a la que se redirige a la persona
//   obtenerPerfil(code)             → cambia el code por un access token y devuelve
//                                     el perfil ya adaptado (ver adaptadores.js)
import { ErrorOAuth } from '../../errores/errores.js';
import { Logger } from '../../utilidades/logger.js';

const TIEMPO_LIMITE_MS = 10_000;

export class EstrategiaOAuth {
  #urlRetorno;
  logger = Logger.obtenerInstancia();

  constructor({ urlRetorno }) {
    if (new.target === EstrategiaOAuth) {
      throw new Error('EstrategiaOAuth es abstracta: use EstrategiaGoogle o EstrategiaFacebook');
    }
    this.#urlRetorno = urlRetorno;
  }

  get urlRetorno() {
    return this.#urlRetorno;
  }

  get nombre() {
    throw new Error('Cada estrategia debe definir su nombre');
  }

  get nombreVisible() {
    return this.nombre.charAt(0).toUpperCase() + this.nombre.slice(1);
  }

  estaConfigurada() {
    throw new Error('Cada estrategia debe implementar estaConfigurada()');
  }

  construirUrlAutorizacion(_estado) {
    throw new Error('Cada estrategia debe implementar construirUrlAutorizacion()');
  }

  async obtenerPerfil(_codigo) {
    throw new Error('Cada estrategia debe implementar obtenerPerfil()');
  }

  // Petición HTTP común a todas las estrategias, con tiempo límite y errores controlados.
  async pedirJson(url, opciones = {}) {
    let respuesta;
    try {
      respuesta = await fetch(url, { ...opciones, signal: AbortSignal.timeout(TIEMPO_LIMITE_MS) });
    } catch (error) {
      this.logger.error(`No hubo respuesta de ${this.nombreVisible}`, { error });
      throw new ErrorOAuth(
        'proveedor_no_disponible',
        `No fue posible comunicarse con ${this.nombreVisible}. Intente de nuevo.`,
        503,
      );
    }

    let cuerpo = null;
    try {
      cuerpo = await respuesta.json();
    } catch {
      cuerpo = null;
    }

    if (!respuesta.ok) {
      // Se registra solo el tipo de error que devuelve el proveedor, no tokens.
      this.logger.advertencia(`${this.nombreVisible} rechazó la petición`, {
        estado: respuesta.status,
        error: cuerpo?.error?.message ?? cuerpo?.error_description ?? cuerpo?.error,
      });
      throw new ErrorOAuth(
        'proveedor_rechazo',
        `${this.nombreVisible} rechazó la autorización. Inicie sesión de nuevo.`,
        502,
      );
    }
    return cuerpo;
  }
}
