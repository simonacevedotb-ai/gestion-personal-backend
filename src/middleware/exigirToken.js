// Este servicio verifica el JWT por sí mismo con el JWT_SECRET compartido.
// Guarda el token en req.token para reenviarlo a srv-gestion al pedir los datos.
// Responde 401 si falta, es falso, está mal formado o expiró.
import jwt from 'jsonwebtoken';
import { entorno } from '../config/entorno.js';
import { ErrorNoAutorizado } from '../errores/errores.js';

export function exigirToken(req, res, next) {
  const encabezado = req.get('authorization') ?? '';
  const coincidencia = /^Bearer\s+(\S+)$/i.exec(encabezado.trim());
  if (!coincidencia) {
    return next(new ErrorNoAutorizado('Falta el token de acceso (Authorization: Bearer <token>)'));
  }
  try {
    const datos = jwt.verify(coincidencia[1], entorno.jwt.secreto, { algorithms: ['HS256'] });
    req.cuenta = { id: Number(datos.sub), correo: datos.correo };
    req.token = coincidencia[1];
    return next();
  } catch (error) {
    const mensaje = error?.name === 'TokenExpiredError' ? 'El token expiró' : 'El token es inválido';
    return next(new ErrorNoAutorizado(mensaje));
  }
}
