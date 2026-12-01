// Clase de dominio PerfilSocial: une una persona con una red social.
// Su identificador es la pareja (redSocialId, usuarioId): una persona no puede
// tener dos perfiles en la misma red.
import { cadenas } from '../../validacion/cadenas.js';
import { recolectarErrores, validarCampo } from '../../validacion/reglas.js';

export class PerfilSocial {
  #redSocialId = null;
  #usuarioId = null;
  #urlPerfil = '';
  #nombreRedSocial = null;

  // Para crear: llegan los tres datos en el cuerpo.
  static desdeSolicitud(datos) {
    const perfil = new PerfilSocial();
    recolectarErrores([
      () => { perfil.redSocialId = datos?.redSocialId; },
      () => { perfil.usuarioId = datos?.usuarioId; },
      () => { perfil.urlPerfil = datos?.urlPerfil; },
    ]);
    return perfil;
  }

  // Para actualizar: los ids vienen en la ruta y solo cambia la dirección del perfil.
  static paraActualizar(redSocialId, usuarioId, datos) {
    const perfil = new PerfilSocial();
    perfil.redSocialId = redSocialId;
    perfil.usuarioId = usuarioId;
    recolectarErrores([() => { perfil.urlPerfil = datos?.urlPerfil; }]);
    return perfil;
  }

  static desdeFila(fila) {
    const perfil = new PerfilSocial();
    perfil.#redSocialId = fila.red_social_id;
    perfil.#usuarioId = fila.usuario_id;
    perfil.#urlPerfil = fila.url_perfil;
    perfil.#nombreRedSocial = fila.nombre_red_social ?? null;
    return perfil;
  }

  get redSocialId() {
    return this.#redSocialId;
  }

  set redSocialId(valor) {
    validarCampo('redSocialId', valor, cadenas.identificador);
    this.#redSocialId = Number(valor);
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  set usuarioId(valor) {
    validarCampo('usuarioId', valor, cadenas.identificador);
    this.#usuarioId = Number(valor);
  }

  get urlPerfil() {
    return this.#urlPerfil;
  }

  set urlPerfil(valor) {
    validarCampo('urlPerfil', valor, cadenas.urlPerfil);
    this.#urlPerfil = valor.trim();
  }

  get nombreRedSocial() {
    return this.#nombreRedSocial;
  }

  toJSON() {
    return {
      redSocialId: this.#redSocialId,
      usuarioId: this.#usuarioId,
      nombreRedSocial: this.#nombreRedSocial,
      urlPerfil: this.#urlPerfil,
    };
  }
}
