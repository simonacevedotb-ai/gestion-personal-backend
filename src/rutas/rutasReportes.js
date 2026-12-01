// Rutas del microservicio. Capas: rutas → middleware → controladores → servicios.
import { Router } from 'express';
import { exigirToken } from '../middleware/exigirToken.js';

export function crearRutasReportes(controladorReportes) {
  const rutas = Router();
  rutas.get('/personas', exigirToken, controladorReportes.descargarPersonas);
  return rutas;
}
