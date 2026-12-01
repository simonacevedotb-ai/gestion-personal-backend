// Reglas de negocio de los perfiles sociales (persona ↔ red social).
import { ErrorNoEncontrado, ErrorSolicitud } from '../errores/errores.js';
import { PerfilSocial } from '../modelos/entidades/PerfilSocial.js';

const NO_EXISTE = 'El perfil social no existe';

export class ServicioPerfilesSociales {
  #repoPerfiles;
  #repoPersonas;
  #repoRedes;

  constructor({ repositorioPerfilesSociales, repositorioPersonas, repositorioRedesSociales }) {
    this.#repoPerfiles = repositorioPerfilesSociales;
    this.#repoPersonas = repositorioPersonas;
    this.#repoRedes = repositorioRedesSociales;
  }

  async listar() {
    return this.#repoPerfiles.listar();
  }

  async listarPorUsuario(usuarioId) {
    if (!(await this.#repoPersonas.buscarActivaPorId(usuarioId))) {
      throw new ErrorNoEncontrado('La persona no existe o fue eliminada');
    }
    return this.#repoPerfiles.listarPorUsuarios([usuarioId]);
  }

  async crear(datos) {
    const perfil = PerfilSocial.desdeSolicitud(datos);

    const detalles = [];
    if (!(await this.#repoPersonas.buscarActivaPorId(perfil.usuarioId))) {
      detalles.push({ campo: 'usuarioId', mensaje: 'No existe una persona activa con ese id' });
    }
    if (!(await this.#repoRedes.buscarPorId(perfil.redSocialId))) {
      detalles.push({ campo: 'redSocialId', mensaje: 'No existe una red social con ese id' });
    }
    if (detalles.length > 0) {
      throw new ErrorSolicitud('La persona o la red social indicada no existe', detalles);
    }

    // Si la persona ya tiene perfil en esa red, el repositorio responde 409.
    return this.#repoPerfiles.crear(perfil);
  }

  async actualizar(redSocialId, usuarioId, datos) {
    const actualizado = await this.#repoPerfiles.actualizar(
      PerfilSocial.paraActualizar(redSocialId, usuarioId, datos),
    );
    if (!actualizado) throw new ErrorNoEncontrado(NO_EXISTE);
    return actualizado;
  }

  async eliminar(redSocialId, usuarioId) {
    const eliminado = await this.#repoPerfiles.eliminar(redSocialId, usuarioId);
    if (!eliminado) throw new ErrorNoEncontrado(NO_EXISTE);
  }
}
