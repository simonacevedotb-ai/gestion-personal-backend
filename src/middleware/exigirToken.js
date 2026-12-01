// Verifica el JWT del encabezado "Authorization: Bearer <token>".
// Responde 401 si falta, es falso, está mal formado o expiró.
import { ErrorNoAutorizado } from '../errores/errores.js';

export function crearMiddlewareToken(servicioSesion) {
  return function exigirToken(req, res, next) {
    const encabezado = req.get('authorization') ?? '';
    const coincidencia = /^Bearer\s+(\S+)$/i.exec(encabezado.trim());
    if (!coincidencia) {
      return next(new ErrorNoAutorizado('Falta el token de acceso (Authorization: Bearer <token>)'));
    }
    try {
      req.cuenta = servicioSesion.verificar(coincidencia[1]);
      return next();
    } catch (error) {
      const mensaje = error?.name === 'TokenExpiredError' ? 'El token expiró' : 'El token es inválido';
      return next(new ErrorNoAutorizado(mensaje));
    }
  };
}
