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

// Acepta 5 o "5"; rechaza 0, negativos, decimales y textos.
export class ReglaEnteroPositivo extends Regla {
  revisar(valor, campo) {
    const valido =
      (typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0) ||
      (typeof valor === 'string' && /^[1-9]\d{0,9}$/.test(valor.trim()) && Number(valor) <= 2147483647);
    return valido ? undefined : `El campo ${campo} debe ser un entero positivo`;
  }
}

export class ReglaBooleano extends Regla {
  revisar(valor, campo) {
    return typeof valor === 'boolean' ? undefined : `El campo ${campo} debe ser true o false`;
  }
}

// Valor dentro de una lista permitida, sin distinguir mayúsculas.
export class ReglaLista extends Regla {
  #permitidos;

  constructor(permitidos) {
    super();
    this.#permitidos = permitidos;
  }

  revisar(valor, campo) {
    const existe = this.#permitidos.some((p) => p.toLowerCase() === valor.trim().toLowerCase());
    return existe ? undefined : `El campo ${campo} debe ser uno de: ${this.#permitidos.join(', ')}`;
  }
}

// Fecha con formato AAAA-MM-DD que exista en el calendario (rechaza 2023-02-30).
export class ReglaFechaReal extends Regla {
  revisar(valor, campo) {
    const texto = valor.trim();
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
    if (!partes) return `El campo ${campo} debe tener el formato AAAA-MM-DD`;
    const [anio, mes, dia] = partes.slice(1).map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    const existe =
      fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
    if (!existe) return `El campo ${campo} no es una fecha real`;
    if (anio < 1900) return `El campo ${campo} no puede ser anterior a 1900`;
    return undefined;
  }
}

export class ReglaFechaNoFutura extends Regla {
  #hoy;

  // hoy() devuelve la fecha actual como AAAA-MM-DD en la zona horaria del negocio.
  constructor(hoy) {
    super();
    this.#hoy = hoy;
  }

  revisar(valor, campo) {
    return valor.trim() > this.#hoy() ? `El campo ${campo} no puede ser una fecha futura` : undefined;
  }
}

export class ReglaUrl extends Regla {
  revisar(valor, campo) {
    const texto = valor.trim();
    if (!/^https?:\/\//i.test(texto)) return `El campo ${campo} debe empezar por http:// o https://`;
    try {
      const url = new URL(texto);
      return url.hostname.includes('.') ? undefined : `El campo ${campo} no es una dirección web válida`;
    } catch {
      return `El campo ${campo} no es una dirección web válida`;
    }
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

// Ejecuta varias asignaciones (setters) y junta en "detalles" todos los campos que fallen,
// para que el cliente vea todos los errores en una sola respuesta.
export function recolectarErrores(asignaciones) {
  const detalles = [];
  for (const asignar of asignaciones) {
    try {
      asignar();
    } catch (error) {
      if (!(error instanceof ErrorValidacion)) throw error;
      detalles.push(...error.detalles);
    }
  }
  if (detalles.length > 0) throw new ErrorValidacion(detalles);
}
