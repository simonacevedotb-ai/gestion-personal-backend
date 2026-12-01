// Patrón Factory Method: la fachada pide un generador por formato ("pdf") y la fábrica
// decide qué clase construir. Agregar otro formato no obliga a tocar la fachada.
import { ErrorSolicitud } from '../errores/errores.js';
import { GeneradorReportePdf } from './GeneradorReportePdf.js';

export class FabricaGeneradoresReporte {
  #creadores = new Map([['pdf', () => new GeneradorReportePdf()]]);

  get formatos() {
    return [...this.#creadores.keys()];
  }

  crear(formato) {
    const creador = this.#creadores.get(String(formato).toLowerCase());
    if (!creador) {
      throw new ErrorSolicitud(
        `Formato de reporte no soportado: "${formato}". Formatos disponibles: ${this.formatos.join(', ')}`,
      );
    }
    return creador();
  }
}
