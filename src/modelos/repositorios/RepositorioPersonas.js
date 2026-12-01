// Patrón Repository: todo el SQL de personal_management.usuario.
// La fecha se lee como texto AAAA-MM-DD (to_char) para que no cambie por zona horaria.
// "Borrar" una persona es un borrado lógico: estado = 0. Los listados solo muestran estado = 1.
import { Persona } from '../entidades/Persona.js';

export class RepositorioPersonas {
  #sql;

  constructor(sql) {
    this.#sql = sql;
  }

  async listarActivas() {
    const filas = await this.#sql`
      SELECT id, nombre_completo, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad
      FROM personal_management.usuario
      WHERE estado = 1
      ORDER BY nombre_completo, id`;
    return filas.map((fila) => Persona.desdeFila(fila));
  }

  async buscarActivaPorId(id) {
    const [fila] = await this.#sql`
      SELECT id, nombre_completo, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad
      FROM personal_management.usuario
      WHERE id = ${id} AND estado = 1`;
    return fila ? Persona.desdeFila(fila) : null;
  }

  async crear(persona) {
    const [fila] = await this.#sql`
      INSERT INTO personal_management.usuario (nombre_completo, fecha_nacimiento, ciudad)
      VALUES (${persona.nombreCompleto}, ${persona.fechaNacimiento}, ${persona.ciudad})
      RETURNING id, nombre_completo, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad`;
    return Persona.desdeFila(fila);
  }

  async actualizar(persona) {
    const [fila] = await this.#sql`
      UPDATE personal_management.usuario
      SET nombre_completo = ${persona.nombreCompleto},
          fecha_nacimiento = ${persona.fechaNacimiento},
          ciudad = ${persona.ciudad},
          actualizado_en = NOW()
      WHERE id = ${persona.id} AND estado = 1
      RETURNING id, nombre_completo, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad`;
    return fila ? Persona.desdeFila(fila) : null;
  }

  async eliminarLogico(id) {
    const [fila] = await this.#sql`
      UPDATE personal_management.usuario
      SET estado = 0, actualizado_en = NOW()
      WHERE id = ${id} AND estado = 1
      RETURNING id`;
    return Boolean(fila);
  }
}
