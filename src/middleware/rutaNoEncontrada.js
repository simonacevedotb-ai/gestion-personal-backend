import { ErrorNoEncontrado } from '../errores/errores.js';

export function rutaNoEncontrada(req, res, next) {
  next(new ErrorNoEncontrado(`La ruta ${req.method} ${req.path} no existe`));
}
