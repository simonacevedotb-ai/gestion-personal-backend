// Rutas del microservicio. Capas: rutas → middleware → controladores → servicios → modelos.
// Todas exigen token (se aplica en app.js antes de montar estas rutas).
import { Router } from 'express';
import { validarParametrosId } from '../middleware/validarParametros.js';

const conId = validarParametrosId('id');
const conUsuarioId = validarParametrosId('usuarioId');
const conPerfilId = validarParametrosId('redSocialId', 'usuarioId');

export function crearRutasPersonas(controlador) {
  const rutas = Router();
  rutas.get('/', controlador.listar);
  rutas.get('/detalle', controlador.listarConDetalle);
  rutas.get('/:id', conId, controlador.obtener);
  rutas.post('/', controlador.crear);
  rutas.put('/:id', conId, controlador.actualizar);
  rutas.delete('/:id', conId, controlador.eliminar);
  return rutas;
}

export function crearRutasTelefonos(controlador) {
  const rutas = Router();
  rutas.get('/', controlador.listar);
  rutas.get('/usuario/:usuarioId', conUsuarioId, controlador.listarPorUsuario);
  rutas.post('/', controlador.crear);
  rutas.put('/:id', conId, controlador.actualizar);
  rutas.delete('/:id', conId, controlador.eliminar);
  return rutas;
}

export function crearRutasRedesSociales(controlador) {
  const rutas = Router();
  rutas.get('/', controlador.listar);
  rutas.post('/', controlador.crear);
  rutas.put('/:id', conId, controlador.actualizar);
  rutas.delete('/:id', conId, controlador.eliminar);
  return rutas;
}

export function crearRutasPerfilesSociales(controlador) {
  const rutas = Router();
  rutas.get('/', controlador.listar);
  rutas.get('/usuario/:usuarioId', conUsuarioId, controlador.listarPorUsuario);
  rutas.post('/', controlador.crear);
  rutas.put('/:redSocialId/:usuarioId', conPerfilId, controlador.actualizar);
  rutas.delete('/:redSocialId/:usuarioId', conPerfilId, controlador.eliminar);
  return rutas;
}
