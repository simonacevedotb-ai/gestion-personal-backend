// Clase de dominio RedSocial (Facebook, Instagram, LinkedIn...).
import { cadenas, normalizarTexto } from '../../validacion/cadenas.js';
import { recolectarErrores, validarCampo } from '../../validacion/reglas.js';

export class RedSocial {
  #id = null;
  #nombre = '';

  static desdeSolicitud(datos, id = null) {
    const red = new RedSocial();
    recolectarErrores([() => { red.nombre = datos?.nombre; }]);
    red.#id = id;
    return red;
  }

  static desdeFila(fila) {
    const red = new RedSocial();
    red.#id = fila.id;
    red.#nombre = fila.nombre;
    return red;
  }

  get id() {
    return this.#id;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    const limpio = normalizarTexto(valor);
    validarCampo('nombre', limpio, cadenas.nombreRed);
    this.#nombre = limpio;
  }

  toJSON() {
    return { id: this.#id, nombre: this.#nombre };
  }
}
