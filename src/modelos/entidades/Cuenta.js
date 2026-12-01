// Clase de dominio Cuenta (quien inicia sesión). Los datos son campos privados (#):
// solo se modifican por setters que validan, y el hash de la contraseña nunca sale
// del objeto (toJSON no lo incluye, así que res.json(cuenta) es seguro).
import { compararContrasena } from '../../utilidades/criptografia.js';
import { normalizarCorreo, normalizarTexto, reglasCuenta } from '../../validacion/esquemas.js';
import { validarCampo } from '../../validacion/reglas.js';

export class Cuenta {
  #id = null;
  #correo = '';
  #nombre = '';
  #passwordHash = null;
  #verificado = false;
  #creadoEn = null;

  constructor({ id = null, correo, nombre, passwordHash = null, verificado = false, creadoEn = null }) {
    this.#id = id;
    this.correo = correo;
    this.nombre = nombre;
    this.#passwordHash = passwordHash;
    this.#verificado = Boolean(verificado);
    this.#creadoEn = creadoEn;
  }

  static desdeFila(fila) {
    return new Cuenta({
      id: fila.id,
      correo: fila.correo,
      nombre: fila.nombre,
      passwordHash: fila.password_hash,
      verificado: fila.verificado,
      creadoEn: fila.creado_en,
    });
  }

  get id() {
    return this.#id;
  }

  get correo() {
    return this.#correo;
  }

  // El correo se guarda sin espacios y en minúsculas.
  set correo(valor) {
    const correo = normalizarCorreo(valor);
    validarCampo('correo', correo, reglasCuenta.correo);
    this.#correo = correo;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    const nombre = normalizarTexto(valor);
    validarCampo('nombre', nombre, reglasCuenta.nombre);
    this.#nombre = nombre;
  }

  get verificado() {
    return this.#verificado;
  }

  get creadoEn() {
    return this.#creadoEn;
  }

  tienePassword() {
    return Boolean(this.#passwordHash);
  }

  establecerPasswordHash(hash) {
    if (typeof hash !== 'string' || !hash.startsWith('scrypt$')) {
      throw new Error('Solo se acepta un hash generado por hashearContrasena()');
    }
    this.#passwordHash = hash;
  }

  async passwordCoincide(contrasena) {
    if (!this.#passwordHash) return false;
    return compararContrasena(contrasena, this.#passwordHash);
  }

  // Datos para guardar en la base de datos (uso interno del repositorio).
  paraPersistencia() {
    return {
      correo: this.#correo,
      nombre: this.#nombre,
      passwordHash: this.#passwordHash,
      verificado: this.#verificado,
    };
  }

  // Lo único que sale en las respuestas: sin contraseña ni hash.
  toJSON() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      verificado: this.#verificado,
      creadoEn: this.#creadoEn,
    };
  }
}
