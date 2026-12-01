// Patrón Singleton: el servicio comparte un único pool de conexiones a PostgreSQL.
// Crear un pool por petición agotaría rápido las conexiones del pooler de Supabase.
import postgres from 'postgres';
import { entorno } from './entorno.js';

export class BaseDatos {
  static #instancia = null;
  static #creando = false;
  #sql;

  constructor() {
    if (!BaseDatos.#creando) {
      throw new Error('Use BaseDatos.obtenerInstancia() en lugar de new BaseDatos()');
    }
    // El paquete "postgres" arma consultas parametrizadas con las plantillas sql`...${valor}`:
    // los valores nunca se concatenan al texto SQL.
    this.#sql = postgres(entorno.baseDatos.url, {
      ssl: entorno.baseDatos.ssl ? 'require' : false,
      prepare: entorno.baseDatos.prepare,
      max: entorno.baseDatos.maxConexiones,
      idle_timeout: 20,
      connect_timeout: 15,
      onnotice: () => {},
    });
  }

  static obtenerInstancia() {
    if (!BaseDatos.#instancia) {
      BaseDatos.#creando = true;
      BaseDatos.#instancia = new BaseDatos();
      BaseDatos.#creando = false;
    }
    return BaseDatos.#instancia;
  }

  get sql() {
    return this.#sql;
  }

  // Ejecuta varias consultas como una sola unidad: o se guardan todas o ninguna.
  transaccion(trabajo) {
    return this.#sql.begin(trabajo);
  }

  async comprobarConexion() {
    await this.#sql`SELECT 1`;
  }

  async cerrar() {
    await this.#sql.end({ timeout: 5 });
  }
}
