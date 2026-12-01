// Patrón Repository: todo el SQL de personal_management.perfil_social.
// La llave primaria es (red_social_id, usuario_id): una persona no puede tener
// dos perfiles en la misma red (23505 → 409).
import { ErrorConflicto, ErrorSolicitud } from '../../errores/errores.js';
import { PerfilSocial } from '../entidades/PerfilSocial.js';

export class RepositorioPerfilesSociales {
  #sql;

  constructor(sql) {
    this.#sql = sql;
  }

  async listar() {
    const filas = await this.#sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS nombre_red_social
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      JOIN personal_management.usuario u ON u.id = p.usuario_id
      WHERE u.estado = 1
      ORDER BY p.usuario_id, r.nombre`;
    return filas.map((fila) => PerfilSocial.desdeFila(fila));
  }

  async listarPorUsuarios(usuarioIds) {
    if (usuarioIds.length === 0) return [];
    const filas = await this.#sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS nombre_red_social
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.usuario_id IN ${this.#sql(usuarioIds)}
      ORDER BY p.usuario_id, r.nombre`;
    return filas.map((fila) => PerfilSocial.desdeFila(fila));
  }

  async crear(perfil) {
    try {
      const [fila] = await this.#sql`
        WITH nuevo AS (
          INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
          VALUES (${perfil.redSocialId}, ${perfil.usuarioId}, ${perfil.urlPerfil})
          RETURNING red_social_id, usuario_id, url_perfil
        )
        SELECT n.red_social_id, n.usuario_id, n.url_perfil, r.nombre AS nombre_red_social
        FROM nuevo n
        JOIN personal_management.red_social r ON r.id = n.red_social_id`;
      return PerfilSocial.desdeFila(fila);
    } catch (error) {
      if (error?.code === '23505') {
        throw new ErrorConflicto('La persona ya tiene un perfil en esa red social');
      }
      if (error?.code === '23503') {
        throw new ErrorSolicitud('La red social o la persona indicada no existe');
      }
      throw error;
    }
  }

  async actualizar(perfil) {
    const [fila] = await this.#sql`
      WITH actualizado AS (
        UPDATE personal_management.perfil_social
        SET url_perfil = ${perfil.urlPerfil}
        WHERE red_social_id = ${perfil.redSocialId} AND usuario_id = ${perfil.usuarioId}
        RETURNING red_social_id, usuario_id, url_perfil
      )
      SELECT a.red_social_id, a.usuario_id, a.url_perfil, r.nombre AS nombre_red_social
      FROM actualizado a
      JOIN personal_management.red_social r ON r.id = a.red_social_id`;
    return fila ? PerfilSocial.desdeFila(fila) : null;
  }

  async eliminar(redSocialId, usuarioId) {
    const [fila] = await this.#sql`
      DELETE FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}
      RETURNING red_social_id`;
    return Boolean(fila);
  }
}
