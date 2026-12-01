// Patrón Decorator: cada clase envuelve a un cliente de srv-gestion, tiene su MISMO
// método obtenerPersonasConDetalle(token) y le agrega un comportamiento sin modificarlo.
// Se apilan en contenedor.js:
//
//   new ClienteConMedicion( new ClienteConReintentos( new ClienteGestionHttp(...) ) )
//
// Así el cliente HTTP solo se ocupa de la petición; reintentar y medir tiempos son
// responsabilidades aparte que se pueden quitar o reordenar.
import { Logger } from '../utilidades/logger.js';

const logger = Logger.obtenerInstancia();
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

// Reintenta cuando srv-gestion está caído, tarda demasiado o responde 5xx
// (por ejemplo, mientras Render lo despierta). No reintenta errores 4xx.
export class ClienteConReintentos {
  #cliente;
  #reintentos;
  #esperaBaseMs;

  constructor(cliente, { reintentos = 1, esperaBaseMs = 1500 } = {}) {
    this.#cliente = cliente;
    this.#reintentos = reintentos;
    this.#esperaBaseMs = esperaBaseMs;
  }

  async obtenerPersonasConDetalle(token) {
    for (let intento = 0; ; intento += 1) {
      try {
        return await this.#cliente.obtenerPersonasConDetalle(token);
      } catch (error) {
        if (error?.reintentable !== true || intento >= this.#reintentos) throw error;
        const espera = this.#esperaBaseMs * 2 ** intento;
        logger.advertencia('Reintentando la consulta a srv-gestion', {
          intento: intento + 1,
          esperaMs: espera,
          motivo: error.message,
        });
        await esperar(espera);
      }
    }
  }

  comprobar() {
    return this.#cliente.comprobar();
  }
}

// Registra cuánto tardó la consulta y cuántas personas llegaron.
export class ClienteConMedicion {
  #cliente;

  constructor(cliente) {
    this.#cliente = cliente;
  }

  async obtenerPersonasConDetalle(token) {
    const inicio = performance.now();
    try {
      const personas = await this.#cliente.obtenerPersonasConDetalle(token);
      logger.info('Datos recibidos de srv-gestion', {
        duracionMs: Math.round(performance.now() - inicio),
        personas: personas.length,
      });
      return personas;
    } catch (error) {
      logger.advertencia('Falló la consulta a srv-gestion', {
        duracionMs: Math.round(performance.now() - inicio),
        motivo: error.message,
      });
      throw error;
    }
  }

  comprobar() {
    return this.#cliente.comprobar();
  }
}
