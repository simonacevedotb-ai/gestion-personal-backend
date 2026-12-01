// Patrón Repository: todo el SQL de personal_management.telefono.
// Solo se ven los teléfonos de personas activas.
import { ErrorSolicitud } from '../../errores/errores.js';
import { Telefono } from '../entidades/Telefono.js';

// 23503: el usuario_id no existe en la tabla usuario.
function traducirError(error) {
  if (error?.code === '23503') throw new ErrorSolicitud('La persona indicada en usuarioId no existe');
  throw error;
}

export class RepositorioTelefonos {
  #sql;

  constructor(sql) {
    this.#sql = sql;
  }

  async listar() {
    const filas = await this.#sql`
      SELECT t.id, t.numero, t.tipo, t.activo, t.usuario_id
      FROM personal_management.telefono t
      JOIN personal_management.usuario u ON u.id = t.usuario_id
      WHERE u.estado = 1
      ORDER BY t.usuario_id, t.id`;
    return filas.map((fila) => Telefono.desdeFila(fila));
  }

  async listarPorUsuarios(usuarioIds) {
    if (usuarioIds.length === 0) return [];
    const filas = await this.#sql`
      SELECT id, numero, tipo, activo, usuario_id
      FROM personal_management.telefono
      WHERE usuario_id IN ${this.#sql(usuarioIds)}
      ORDER BY usuario_id, id`;
    return filas.map((fila) => Telefono.desdeFila(fila));
  }

  async buscarPorId(id) {
    const [fila] = await this.#sql`
      SELECT t.id, t.numero, t.tipo, t.activo, t.usuario_id
      FROM personal_management.telefono t
      JOIN personal_management.usuario u ON u.id = t.usuario_id
      WHERE t.id = ${id} AND u.estado = 1`;
    return fila ? Telefono.desdeFila(fila) : null;
  }

  async crear(telefono) {
    try {
      const [fila] = await this.#sql`
        INSERT INTO personal_management.telefono (numero, tipo, activo, usuario_id)
        VALUES (${telefono.numero}, ${telefono.tipo}, ${telefono.activo}, ${telefono.usuarioId})
        RETURNING id, numero, tipo, activo, usuario_id`;
      return Telefono.desdeFila(fila);
    } catch (error) {
      return traducirError(error);
    }
  }

  async actualizar(telefono) {
    try {
      const [fila] = await this.#sql`
        UPDATE personal_management.telefono
        SET numero = ${telefono.numero},
            tipo = ${telefono.tipo},
            activo = ${telefono.activo},
            usuario_id = ${telefono.usuarioId}
        WHERE id = ${telefono.id}
        RETURNING id, numero, tipo, activo, usuario_id`;
      return fila ? Telefono.desdeFila(fila) : null;
    } catch (error) {
      return traducirError(error);
    }
  }

  async eliminar(id) {
    const [fila] = await this.#sql`
      DELETE FROM personal_management.telefono
      WHERE id = ${id}
      RETURNING id`;
    return Boolean(fila);
  }
}
