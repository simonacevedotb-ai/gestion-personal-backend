// Patrón Repository: todo el SQL de personal_management.red_social.
// Traduce los códigos de PostgreSQL a errores del negocio:
//   23505 (nombre repetido)          → 409
//   23503 al borrar (tiene perfiles) → 409
import { ErrorConflicto } from '../../errores/errores.js';
import { RedSocial } from '../entidades/RedSocial.js';

function traducirDuplicado(error) {
  if (error?.code === '23505') throw new ErrorConflicto('Ya existe una red social con ese nombre');
  throw error;
}

export class RepositorioRedesSociales {
  #sql;

  constructor(sql) {
    this.#sql = sql;
  }

  async listar() {
    const filas = await this.#sql`
      SELECT id, nombre FROM personal_management.red_social ORDER BY nombre`;
    return filas.map((fila) => RedSocial.desdeFila(fila));
  }

  async buscarPorId(id) {
    const [fila] = await this.#sql`
      SELECT id, nombre FROM personal_management.red_social WHERE id = ${id}`;
    return fila ? RedSocial.desdeFila(fila) : null;
  }

  async crear(red) {
    try {
      const [fila] = await this.#sql`
        INSERT INTO personal_management.red_social (nombre)
        VALUES (${red.nombre})
        RETURNING id, nombre`;
      return RedSocial.desdeFila(fila);
    } catch (error) {
      return traducirDuplicado(error);
    }
  }

  async actualizar(red) {
    try {
      const [fila] = await this.#sql`
        UPDATE personal_management.red_social
        SET nombre = ${red.nombre}
        WHERE id = ${red.id}
        RETURNING id, nombre`;
      return fila ? RedSocial.desdeFila(fila) : null;
    } catch (error) {
      return traducirDuplicado(error);
    }
  }

  async eliminar(id) {
    try {
      const [fila] = await this.#sql`
        DELETE FROM personal_management.red_social
        WHERE id = ${id}
        RETURNING id`;
      return Boolean(fila);
    } catch (error) {
      if (error?.code === '23503') {
        throw new ErrorConflicto('No se puede eliminar la red social porque tiene perfiles asociados');
      }
      throw error;
    }
  }
}
