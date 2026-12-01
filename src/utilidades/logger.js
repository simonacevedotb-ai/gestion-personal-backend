// Patrón Singleton: todo el servicio escribe sus registros por una única instancia,
// con el mismo formato (una línea JSON por evento), lo que facilita leer los logs en Render.
const NOMBRE_SERVICIO = 'srv-autenticacion';

function serializar(datos) {
  const resultado = {};
  for (const [clave, valor] of Object.entries(datos ?? {})) {
    resultado[clave] =
      valor instanceof Error
        ? { nombre: valor.name, mensaje: valor.message, codigo: valor.code, pila: valor.stack }
        : valor;
  }
  return resultado;
}

export class Logger {
  static #instancia = null;
  static #creando = false;

  constructor() {
    if (!Logger.#creando) {
      throw new Error('Use Logger.obtenerInstancia() en lugar de new Logger()');
    }
  }

  static obtenerInstancia() {
    if (!Logger.#instancia) {
      Logger.#creando = true;
      Logger.#instancia = new Logger();
      Logger.#creando = false;
    }
    return Logger.#instancia;
  }

  #escribir(nivel, mensaje, datos) {
    const linea = JSON.stringify({
      fecha: new Date().toISOString(),
      nivel,
      servicio: NOMBRE_SERVICIO,
      mensaje,
      ...serializar(datos),
    });
    if (nivel === 'error') console.error(linea);
    else if (nivel === 'advertencia') console.warn(linea);
    else console.log(linea);
  }

  info(mensaje, datos) {
    this.#escribir('info', mensaje, datos);
  }

  advertencia(mensaje, datos) {
    this.#escribir('advertencia', mensaje, datos);
  }

  error(mensaje, datos) {
    this.#escribir('error', mensaje, datos);
  }
}
