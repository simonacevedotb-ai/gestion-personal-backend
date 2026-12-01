// Reglas de negocio de las personas. No conoce req/res ni escribe SQL.
import { ErrorNoEncontrado } from '../errores/errores.js';
import { Persona } from '../modelos/entidades/Persona.js';

const NO_EXISTE = 'La persona no existe o fue eliminada';

export class ServicioPersonas {
  #repoPersonas;
  #repoTelefonos;
  #repoPerfiles;

  constructor({ repositorioPersonas, repositorioTelefonos, repositorioPerfilesSociales }) {
    this.#repoPersonas = repositorioPersonas;
    this.#repoTelefonos = repositorioTelefonos;
    this.#repoPerfiles = repositorioPerfilesSociales;
  }

  async listar() {
    return this.#repoPersonas.listarActivas();
  }

  async obtenerActiva(id) {
    const persona = await this.#repoPersonas.buscarActivaPorId(id);
    if (!persona) throw new ErrorNoEncontrado(NO_EXISTE);
    return persona;
  }

  // GET /api/usuarios/:id → la persona con sus teléfonos y perfiles.
  async obtenerDetalle(id) {
    const persona = await this.obtenerActiva(id);
    const [detalle] = await this.#unirDetalle([persona]);
    return detalle;
  }

  // GET /api/usuarios/detalle → todas las personas activas con teléfonos y perfiles,
  // en una sola respuesta (lo usa srv-reportes para el PDF).
  async listarConDetalle() {
    return this.#unirDetalle(await this.#repoPersonas.listarActivas());
  }

  async crear(datos) {
    return this.#repoPersonas.crear(Persona.desdeSolicitud(datos));
  }

  async actualizar(id, datos) {
    const actualizada = await this.#repoPersonas.actualizar(Persona.desdeSolicitud(datos, id));
    if (!actualizada) throw new ErrorNoEncontrado(NO_EXISTE);
    return actualizada;
  }

  // Borrado lógico: la persona pasa a estado 0 y deja de aparecer en los listados.
  async eliminar(id) {
    const eliminada = await this.#repoPersonas.eliminarLogico(id);
    if (!eliminada) throw new ErrorNoEncontrado(NO_EXISTE);
  }

  // Tres consultas (personas, teléfonos, perfiles) y se agrupan en memoria por persona.
  async #unirDetalle(personas) {
    const ids = personas.map((persona) => persona.id);
    const [telefonos, perfiles] = await Promise.all([
      this.#repoTelefonos.listarPorUsuarios(ids),
      this.#repoPerfiles.listarPorUsuarios(ids),
    ]);
    return personas.map((persona) => ({
      ...persona.toJSON(),
      telefonos: telefonos.filter((t) => t.usuarioId === persona.id).map((t) => t.toJSON()),
      perfilesSociales: perfiles.filter((p) => p.usuarioId === persona.id).map((p) => p.toJSON()),
    }));
  }
}
