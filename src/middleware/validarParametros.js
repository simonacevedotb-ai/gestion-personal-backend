// Valida que los parámetros de la ruta (:id, :usuarioId, :redSocialId) sean enteros
// positivos antes de llegar al controlador. Responde 400 indicando cuál falló.
import { ErrorValidacion } from '../errores/errores.js';
import { cadenas } from '../validacion/cadenas.js';

export function validarParametrosId(...nombres) {
  return function validarIds(req, res, next) {
    const detalles = [];
    for (const nombre of nombres) {
      const mensaje = cadenas.identificador.validar(req.params[nombre], nombre);
      if (mensaje) detalles.push({ campo: nombre, mensaje });
    }
    if (detalles.length > 0) return next(new ErrorValidacion(detalles, 'Parámetros de ruta inválidos'));
    return next();
  };
}
