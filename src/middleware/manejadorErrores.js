// Manejador de errores centralizado: traduce cualquier error a un código HTTP y al
// formato común { error, detalles }. El cliente nunca recibe trazas ni SQL;
// el detalle completo queda en el log del servidor.
import { ErrorHttp } from '../errores/errores.js';
import { Logger } from '../utilidades/logger.js';

const logger = Logger.obtenerInstancia();

const ERRORES_CONEXION_BD = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'ETIMEDOUT',
  'CONNECT_TIMEOUT',
  'CONNECTION_CLOSED',
  'CONNECTION_ENDED',
  'CONNECTION_DESTROYED',
]);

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
  // Códigos de PostgreSQL más comunes.
  switch (error?.code) {
    case '23505':
      return { estado: 409, mensaje: 'El registro ya existe', detalles: [] };
    case '23503':
      return { estado: 400, mensaje: 'Se hace referencia a un registro que no existe', detalles: [] };
    case '22001':
      return { estado: 400, mensaje: 'Un texto supera el tamaño permitido', detalles: [] };
    case '22P02':
    case '22007':
    case '22008':
      return { estado: 400, mensaje: 'Un dato tiene un formato inválido', detalles: [] };
    default:
      break;
  }
  if (ERRORES_CONEXION_BD.has(error?.code)) {
    return { estado: 503, mensaje: 'La base de datos no está disponible. Intente más tarde.', detalles: [] };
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
