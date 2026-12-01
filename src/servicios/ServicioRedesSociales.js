// Reglas de negocio de las redes sociales.
// No se puede eliminar una red que tenga perfiles asociados (el repositorio responde 409).
import { ErrorNoEncontrado } from '../errores/errores.js';
import { RedSocial } from '../modelos/entidades/RedSocial.js';

const NO_EXISTE = 'La red social no existe';

export class ServicioRedesSociales {
  #repoRedes;

  constructor({ repositorioRedesSociales }) {
    this.#repoRedes = repositorioRedesSociales;
  }

  async listar() {
    return this.#repoRedes.listar();
  }

  async crear(datos) {
    return this.#repoRedes.crear(RedSocial.desdeSolicitud(datos));
  }

  async actualizar(id, datos) {
    const actualizada = await this.#repoRedes.actualizar(RedSocial.desdeSolicitud(datos, id));
    if (!actualizada) throw new ErrorNoEncontrado(NO_EXISTE);
    return actualizada;
  }

  async eliminar(id) {
    const eliminada = await this.#repoRedes.eliminar(id);
    if (!eliminada) throw new ErrorNoEncontrado(NO_EXISTE);
  }
}
