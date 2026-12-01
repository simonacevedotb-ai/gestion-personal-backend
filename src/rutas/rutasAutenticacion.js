// Rutas del microservicio. Capas: rutas → middleware → controladores → servicios → modelos.
import { Router } from 'express';

export function crearRutasAutenticacion({ controladorAutenticacion, controladorOAuth, exigirToken }) {
  const rutas = Router();

  // Ingreso con correo y verificación
  rutas.post('/registro', controladorAutenticacion.registrar);
  rutas.post('/verificar', controladorAutenticacion.verificarConCodigo);
  rutas.get('/verificar', controladorAutenticacion.verificarConEnlace);
  rutas.post('/reenviar-verificacion', controladorAutenticacion.reenviarVerificacion);
  rutas.post('/login', controladorAutenticacion.iniciarSesion);

  // OAuth 2.0
  rutas.get('/google', controladorOAuth.iniciar('google'));
  rutas.get('/google/callback', controladorOAuth.callback('google'));
  rutas.get('/facebook', controladorOAuth.iniciar('facebook'));
  rutas.get('/facebook/callback', controladorOAuth.callback('facebook'));
  rutas.post('/oauth/token', controladorOAuth.canjearCodigo);
  rutas.get('/oauth/resultado', controladorOAuth.mostrarResultado);

  // Sesión
  rutas.get('/perfil', exigirToken, controladorAutenticacion.perfil);

  return rutas;
}
