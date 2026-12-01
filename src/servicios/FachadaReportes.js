// Patrón Facade: el controlador solo llama generarReportePersonas() y la fachada
// coordina por dentro todos los pasos:
//   1. elegir el generador (fábrica)
//   2. pedir los datos a srv-gestion (cliente HTTP con reintentos y medición)
//   3. limpiar los datos recibidos
//   4. generar el archivo y armar el nombre reporte_personas_AAAA-MM-DD.pdf
import { ErrorHttp } from '../errores/errores.js';
import { Logger } from '../utilidades/logger.js';

const logger = Logger.obtenerInstancia();
const texto = (valor) => (typeof valor === 'string' ? valor : valor == null ? '' : String(valor));

// Se valida la forma de cada persona: si srv-gestion cambia algo, el PDF no se rompe.
function normalizarPersona(persona) {
  return {
    nombreCompleto: texto(persona?.nombreCompleto),
    fechaNacimiento: texto(persona?.fechaNacimiento),
    edad: Number.isInteger(persona?.edad) ? persona.edad : null,
    ciudad: texto(persona?.ciudad),
    telefonos: Array.isArray(persona?.telefonos)
      ? persona.telefonos.map((t) => ({ numero: texto(t?.numero), tipo: texto(t?.tipo), activo: t?.activo === true }))
      : [],
    perfilesSociales: Array.isArray(persona?.perfilesSociales)
      ? persona.perfilesSociales.map((p) => ({ red: texto(p?.nombreRedSocial), url: texto(p?.urlPerfil) }))
      : [],
  };
}

export class FachadaReportes {
  #clienteGestion;
  #fabrica;
  #zonaHoraria;

  constructor({ clienteGestion, fabricaGeneradores, zonaHoraria }) {
    this.#clienteGestion = clienteGestion;
    this.#fabrica = fabricaGeneradores;
    this.#zonaHoraria = zonaHoraria;
  }

  async generarReportePersonas({ token, correoSolicitante, formato = 'pdf' }) {
    const generador = this.#fabrica.crear(formato);

    // Si srv-gestion no responde, aquí se lanza 502/503 y NO se genera ningún archivo.
    const personas = (await this.#clienteGestion.obtenerPersonasConDetalle(token)).map(normalizarPersona);

    const fechaGeneracion = new Date();
    let contenido;
    try {
      contenido = await generador.generar({
        titulo: 'Reporte de personal registrado',
        personas,
        correoSolicitante,
        fechaGeneracion,
        zonaHoraria: this.#zonaHoraria,
      });
    } catch (error) {
      logger.error('Falló la generación del reporte', { formato, error });
      throw new ErrorHttp(500, 'No se pudo generar el reporte. Intente de nuevo.');
    }

    return {
      contenido,
      tipoContenido: generador.tipoContenido,
      nombreArchivo: `reporte_personas_${this.#fechaArchivo(fechaGeneracion)}.${generador.extension}`,
      totalPersonas: personas.length,
    };
  }

  // AAAA-MM-DD en la hora de Colombia (en-CA usa justamente ese formato).
  #fechaArchivo(fecha) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: this.#zonaHoraria,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(fecha);
  }
}
