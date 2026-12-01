// Patrón Repository: todo el SQL de la tabla authentication.cuenta vive aquí.
// Los servicios piden y reciben objetos Cuenta, sin saber cómo se guardan.
// Cada método acepta "db" para poder ejecutarse dentro de una transacción.
import { Cuenta } from '../entidades/Cuenta.js';

export class RepositorioCuentas {
  #sql;

  constructor(sql) {
    this.#sql = sql;
  }

  async buscarPorId(id, db = this.#sql) {
    const [fila] = await db`
      SELECT id, correo, nombre, password_hash, verificado, creado_en
      FROM authentication.cuenta
      WHERE id = ${id}`;
    return fila ? Cuenta.desdeFila(fila) : null;
  }

  async buscarPorCorreo(correo, db = this.#sql) {
    const [fila] = await db`
      SELECT id, correo, nombre, password_hash, verificado, creado_en
      FROM authentication.cuenta
      WHERE correo = ${correo}`;
    return fila ? Cuenta.desdeFila(fila) : null;
  }

  // Bloquea la fila hasta terminar la transacción (evita vincular dos veces en paralelo).
  async buscarPorCorreoParaActualizar(correo, db) {
    const [fila] = await db`
      SELECT id, correo, nombre, password_hash, verificado, creado_en
      FROM authentication.cuenta
      WHERE correo = ${correo}
      FOR UPDATE`;
    return fila ? Cuenta.desdeFila(fila) : null;
  }

  async crear(cuenta, db = this.#sql) {
    const datos = cuenta.paraPersistencia();
    const [fila] = await db`
      INSERT INTO authentication.cuenta (correo, nombre, password_hash, verificado)
      VALUES (${datos.correo}, ${datos.nombre}, ${datos.passwordHash}, ${datos.verificado})
      RETURNING id, correo, nombre, password_hash, verificado, creado_en`;
    return Cuenta.desdeFila(fila);
  }

  // Una cuenta sin verificar que se vincula con Google/Facebook queda verificada
  // (el proveedor ya confirmó el correo) y se anula su contraseña: quien la registró
  // pudo no ser el dueño real del correo.
  async verificarYAnularPassword(id, db = this.#sql) {
    await db`
      UPDATE authentication.cuenta
      SET verificado = TRUE, password_hash = NULL, actualizado_en = NOW()
      WHERE id = ${id}`;
  }
}
