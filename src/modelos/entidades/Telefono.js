// Clase de dominio Telefono. El tipo solo puede ser Celular, Fijo, Trabajo u Otro.
import { cadenas, TIPOS_TELEFONO } from '../../validacion/cadenas.js';
import { recolectarErrores, validarCampo } from '../../validacion/reglas.js';

export class Telefono {
  #id = null;
  #numero = '';
  #tipo = '';
  #activo = true;
  #usuarioId = null;

  // activoPorDefecto: valor que se usa si el cliente no envía "activo".
  static desdeSolicitud(datos, { id = null, activoPorDefecto = true } = {}) {
    const telefono = new Telefono();
    recolectarErrores([
      () => { telefono.numero = datos?.numero; },
      () => { telefono.tipo = datos?.tipo; },
      () => { telefono.usuarioId = datos?.usuarioId; },
      () => { telefono.activo = datos?.activo ?? activoPorDefecto; },
    ]);
    telefono.#id = id;
    return telefono;
  }

  static desdeFila(fila) {
    const telefono = new Telefono();
    telefono.#id = fila.id;
    telefono.#numero = fila.numero;
    telefono.#tipo = fila.tipo;
    telefono.#activo = fila.activo;
    telefono.#usuarioId = fila.usuario_id;
    return telefono;
  }

  get id() {
    return this.#id;
  }

  get numero() {
    return this.#numero;
  }

  set numero(valor) {
    validarCampo('numero', valor, cadenas.numero);
    this.#numero = valor.trim();
  }

  get tipo() {
    return this.#tipo;
  }

  // Se guarda con la forma oficial ("celular" → "Celular").
  set tipo(valor) {
    validarCampo('tipo', valor, cadenas.tipo);
    this.#tipo = TIPOS_TELEFONO.find((t) => t.toLowerCase() === valor.trim().toLowerCase());
  }

  get activo() {
    return this.#activo;
  }

  set activo(valor) {
    validarCampo('activo', valor, cadenas.activo);
    this.#activo = valor;
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  set usuarioId(valor) {
    validarCampo('usuarioId', valor, cadenas.identificador);
    this.#usuarioId = Number(valor);
  }

  toJSON() {
    return {
      id: this.#id,
      numero: this.#numero,
      tipo: this.#tipo,
      activo: this.#activo,
      usuarioId: this.#usuarioId,
    };
  }
}
