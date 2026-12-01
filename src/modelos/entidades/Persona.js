// Clase de dominio Persona (tabla usuario). Campos privados (#) con setters que validan.
// La edad NO se guarda ni se recibe del cliente: se calcula en el servidor con la
// fecha de nacimiento. El estado (1 activa, 0 borrada) tampoco se toma del cliente.
import { cadenas, fechaHoy, normalizarTexto } from '../../validacion/cadenas.js';
import { recolectarErrores, validarCampo } from '../../validacion/reglas.js';

export function calcularEdad(fechaNacimiento, hoy = fechaHoy()) {
  const [anioN, mesN, diaN] = fechaNacimiento.split('-').map(Number);
  const [anioH, mesH, diaH] = hoy.split('-').map(Number);
  let edad = anioH - anioN;
  if (mesH < mesN || (mesH === mesN && diaH < diaN)) edad -= 1;
  return edad;
}

export class Persona {
  #id = null;
  #nombreCompleto = '';
  #fechaNacimiento = '';
  #ciudad = '';

  // Desde el cuerpo de una petición: valida todos los campos y reporta todos los errores.
  static desdeSolicitud(datos, id = null) {
    const persona = new Persona();
    recolectarErrores([
      () => { persona.nombreCompleto = datos?.nombreCompleto; },
      () => { persona.fechaNacimiento = datos?.fechaNacimiento; },
      () => { persona.ciudad = datos?.ciudad; },
    ]);
    persona.#id = id;
    return persona;
  }

  // Desde una fila de la base de datos (datos que ya fueron validados al guardarse).
  static desdeFila(fila) {
    const persona = new Persona();
    persona.#id = fila.id;
    persona.#nombreCompleto = fila.nombre_completo;
    persona.#fechaNacimiento = fila.fecha_nacimiento;
    persona.#ciudad = fila.ciudad;
    return persona;
  }

  get id() {
    return this.#id;
  }

  get nombreCompleto() {
    return this.#nombreCompleto;
  }

  set nombreCompleto(valor) {
    const limpio = normalizarTexto(valor);
    validarCampo('nombreCompleto', limpio, cadenas.nombreCompleto);
    this.#nombreCompleto = limpio;
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  set fechaNacimiento(valor) {
    validarCampo('fechaNacimiento', valor, cadenas.fechaNacimiento);
    this.#fechaNacimiento = valor.trim();
  }

  get ciudad() {
    return this.#ciudad;
  }

  set ciudad(valor) {
    const limpio = normalizarTexto(valor);
    validarCampo('ciudad', limpio, cadenas.ciudad);
    this.#ciudad = limpio;
  }

  get edad() {
    return calcularEdad(this.#fechaNacimiento);
  }

  toJSON() {
    return {
      id: this.#id,
      nombreCompleto: this.#nombreCompleto,
      fechaNacimiento: this.#fechaNacimiento,
      edad: this.edad,
      ciudad: this.#ciudad,
    };
  }
}
