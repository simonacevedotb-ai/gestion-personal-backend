// Patrón Repository para authentication.identidad_externa:
// guarda qué cuenta corresponde a cada usuario de Google o Facebook.
import { Cuenta } from '../entidades/Cuenta.js';

export class RepositorioIdentidades {
  #sql;

  constructor(sql) {
    this.#sql = sql;
  }

  async buscarCuentaPorIdentidad(proveedor, idExterno, db = this.#sql) {
    const [fila] = await db`
      SELECT c.id, c.correo, c.nombre, c.password_hash, c.verificado, c.creado_en
      FROM authentication.identidad_externa i
      JOIN authentication.cuenta c ON c.id = i.cuenta_id
      WHERE i.proveedor = ${proveedor} AND i.proveedor_usuario_id = ${idExterno}`;
    return fila ? Cuenta.desdeFila(fila) : null;
  }

  async crear({ cuentaId, proveedor, idExterno, correo }, db = this.#sql) {
    await db`
      INSERT INTO authentication.identidad_externa (cuenta_id, proveedor, proveedor_usuario_id, correo)
      VALUES (${cuentaId}, ${proveedor}, ${idExterno}, ${correo})`;
  }

  async listarProveedoresDeCuenta(cuentaId, db = this.#sql) {
    const filas = await db`
      SELECT proveedor
      FROM authentication.identidad_externa
      WHERE cuenta_id = ${cuentaId}
      ORDER BY proveedor`;
    return filas.map((fila) => fila.proveedor);
  }
}
