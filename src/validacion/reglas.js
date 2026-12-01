// Patrón Chain of Responsibility: cada regla revisa una sola cosa del valor y,
// si está bien, le pasa el valor a la siguiente regla de la cadena.
// La primera regla que falla corta la cadena y devuelve el mensaje de error.
// Así un campo vacío da "es obligatorio" y no cinco mensajes a la vez.
import { ErrorValidacion } from '../errores/errores.js';

// Una regla puede devolver DETENER para terminar la cadena dando el valor por válido
// (por ejemplo, un campo opcional que no se envió).
const DETENER = Symbol('detener-cadena');

export class Regla {
  #siguiente = null;

  enlazar(siguiente) {
    this.#siguiente = siguiente;
    return siguiente;
  }

  validar(valor, campo) {
    const resultado = this.revisar(valor, campo);
    if (resultado === DETENER) return null;
    if (typeof resultado === 'string') return resultado;
    return this.#siguiente ? this.#siguiente.validar(valor, campo) : null;
  }

  // Devuelve un mensaje (texto) si falla, DETENER para terminar, o undefined para seguir.
  revisar(_valor, _campo) {
    throw new Error('Cada regla debe implementar revisar()');
  }
}

export class ReglaObligatorio extends Regla {
  revisar(valor, campo) {
    const vacio =
      valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');
    return vacio ? `El campo ${campo} es obligatorio` : undefined;
  }
}

export class ReglaOpcional extends Regla {
  revisar(valor) {
    return valor === undefined || valor === null ? DETENER : undefined;
  }
}

export class ReglaTexto extends Regla {
  revisar(valor, campo) {
    return typeof valor === 'string' ? undefined : `El campo ${campo} debe ser texto`;
  }
}

export class ReglaLongitud extends Regla {
  #minimo;
  #maximo;

  constructor({ minimo = 0, maximo = Infinity }) {
    super();
    this.#minimo = minimo;
    this.#maximo = maximo;
  }

  revisar(valor, campo) {
    const longitud = valor.trim().length;
    if (longitud < this.#minimo) {
      return `El campo ${campo} debe tener al menos ${this.#minimo} caracteres`;
    }
    if (longitud > this.#maximo) {
      return `El campo ${campo} no puede superar ${this.#maximo} caracteres`;
    }
    return undefined;
  }
}

export class ReglaPatron extends Regla {
  #patron;
  #mensaje;

  constructor(patron, mensaje) {
    super();
    this.#patron = patron;
    this.#mensaje = mensaje;
  }

  revisar(valor, campo) {
    return this.#patron.test(valor.trim()) ? undefined : this.#mensaje.replace('{campo}', campo);
  }
}

export class ReglaCorreo extends Regla {
  revisar(valor, campo) {
    const correo = valor.trim().toLowerCase();
    const valido = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(correo) && !correo.includes('..');
    return valido ? undefined : `El campo ${campo} no tiene un formato de correo válido`;
  }
}

export class ReglaContrasenaSegura extends Regla {
  revisar(valor, campo) {
    const faltantes = [];
    if (valor.length < 8) faltantes.push('mínimo 8 caracteres');
    if (!/\p{Lu}/u.test(valor)) faltantes.push('una mayúscula');
    if (!/\p{Ll}/u.test(valor)) faltantes.push('una minúscula');
    if (!/\d/.test(valor)) faltantes.push('un número');
    if (valor.length > 128) return `El campo ${campo} no puede superar 128 caracteres`;
    return faltantes.length
      ? `El campo ${campo} debe tener ${faltantes.join(', ')}`
      : undefined;
  }
}

// Une las reglas en orden y devuelve la primera, que es por donde entra el valor.
export function crearCadena(...reglas) {
  for (let i = 0; i < reglas.length - 1; i += 1) {
    reglas[i].enlazar(reglas[i + 1]);
  }
  return reglas[0];
}

// Valida un solo campo y lanza 400 con el detalle si falla.
export function validarCampo(campo, valor, cadena) {
  const mensaje = cadena.validar(valor, campo);
  if (mensaje) throw new ErrorValidacion([{ campo, mensaje }]);
}

// Valida varios campos a la vez y reporta todos los que fallen en "detalles".
export function validarObjeto(esquema, datos) {
  const detalles = [];
  for (const [campo, cadena] of Object.entries(esquema)) {
    const mensaje = cadena.validar(datos?.[campo], campo);
    if (mensaje) detalles.push({ campo, mensaje });
  }
  if (detalles.length > 0) throw new ErrorValidacion(detalles);
}
