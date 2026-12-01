// Manejador de errores centralizado: traduce cualquier error a un código HTTP y al
// formato común { error, detalles }. El cliente nunca recibe trazas ni datos internos;
// el detalle completo queda en el log del servidor. Ante un error se responde JSON,
// nunca un PDF incompleto.
import { ErrorHttp } from '../errores/errores.js';
import { Logger } from '../utilidades/logger.js';

const logger = Logger.obtenerInstancia();

function traducir(error) {
  if (error instanceof ErrorHttp) {
    return { estado: error.estado, mensaje: error.message, detalles: error.detalles };
  }
  if (error?.type === 'entity.parse.failed') {
    return { estado: 400, mensaje: 'El cuerpo de la petición no es un JSON válido', detalles: [] };
  }
  if (error?.type === 'entity.too.large') {
    return { estado: 400, mensaje: 'El cuerpo de la petición es demasiado grande', detalles: [] };
  }
  return { estado: 500, mensaje: 'Error interno del servidor', detalles: [] };
}

// Express reconoce un manejador de errores porque recibe 4 parámetros.
export function manejadorErrores(error, req, res, next) {
  if (res.headersSent) return next(error);

  const { estado, mensaje, detalles } = traducir(error);
  const contexto = { metodo: req.method, ruta: req.originalUrl.split('?')[0], estado };

  if (estado >= 500) logger.error(mensaje, { ...contexto, error });
  else logger.advertencia(mensaje, contexto);

  return res.status(estado).json({ error: mensaje, detalles: detalles ?? [] });
}
