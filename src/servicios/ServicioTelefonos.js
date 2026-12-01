// Reglas de negocio de los teléfonos.
import { ErrorNoEncontrado, ErrorSolicitud } from '../errores/errores.js';
import { Telefono } from '../modelos/entidades/Telefono.js';

const NO_EXISTE = 'El teléfono no existe';

export class ServicioTelefonos {
  #repoTelefonos;
  #repoPersonas;

  constructor({ repositorioTelefonos, repositorioPersonas }) {
    this.#repoTelefonos = repositorioTelefonos;
    this.#repoPersonas = repositorioPersonas;
  }

  async listar() {
    return this.#repoTelefonos.listar();
  }

  async listarPorUsuario(usuarioId) {
    if (!(await this.#repoPersonas.buscarActivaPorId(usuarioId))) {
      throw new ErrorNoEncontrado('La persona no existe o fue eliminada');
    }
    return this.#repoTelefonos.listarPorUsuarios([usuarioId]);
  }

  async crear(datos) {
    const telefono = Telefono.desdeSolicitud(datos);
    await this.#exigirPersonaActiva(telefono.usuarioId);
    return this.#repoTelefonos.crear(telefono);
  }

  async actualizar(id, datos) {
    const actual = await this.#repoTelefonos.buscarPorId(id);
    if (!actual) throw new ErrorNoEncontrado(NO_EXISTE);
    // Si no se envía "activo", se conserva el valor que tenía.
    const telefono = Telefono.desdeSolicitud(datos, { id, activoPorDefecto: actual.activo });
    await this.#exigirPersonaActiva(telefono.usuarioId);
    const actualizado = await this.#repoTelefonos.actualizar(telefono);
    if (!actualizado) throw new ErrorNoEncontrado(NO_EXISTE);
    return actualizado;
  }

  async eliminar(id) {
    if (!(await this.#repoTelefonos.buscarPorId(id))) throw new ErrorNoEncontrado(NO_EXISTE);
    await this.#repoTelefonos.eliminar(id);
  }

  // Referencia inexistente → 400 (según la tabla de códigos del enunciado).
  async #exigirPersonaActiva(usuarioId) {
    if (!(await this.#repoPersonas.buscarActivaPorId(usuarioId))) {
      throw new ErrorSolicitud('La persona indicada en usuarioId no existe o fue eliminada', [
        { campo: 'usuarioId', mensaje: 'No existe una persona activa con ese id' },
      ]);
    }
  }
}
