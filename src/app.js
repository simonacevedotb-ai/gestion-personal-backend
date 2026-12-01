import cors from 'cors';
import express from 'express';
import { entorno } from './config/entorno.js';
import { crearContenedor } from './contenedor.js';
import { exigirToken } from './middleware/exigirToken.js';
import { manejadorErrores } from './middleware/manejadorErrores.js';
import { rutaNoEncontrada } from './middleware/rutaNoEncontrada.js';
import {
  crearRutasPerfilesSociales,
  crearRutasPersonas,
  crearRutasRedesSociales,
  crearRutasTelefonos,
} from './rutas/rutas.js';
import { Logger } from './utilidades/logger.js';

const origenesCors = (valor) =>
  valor === '*' ? '*' : valor.split(',').map((origen) => origen.trim()).filter(Boolean);

export function crearApp() {
  const contenedor = crearContenedor();
  const logger = Logger.obtenerInstancia();
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors({ origin: origenesCors(entorno.corsOrigenes) }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (req, res) => {
    res.json({
      servicio: entorno.servicio,
      estado: 'activo',
      mensaje: 'Microservicio de gestión de personal funcionando',
      fecha: new Date().toISOString(),
    });
  });

  app.get('/salud', async (req, res) => {
    try {
      await contenedor.baseDatos.comprobarConexion();
      res.json({ servicio: entorno.servicio, baseDatos: 'conectada' });
    } catch (error) {
      logger.error('La base de datos no responde', { error });
      res.status(503).json({ error: 'La base de datos no está disponible', detalles: [] });
    }
  });

  // Todo lo que está bajo /api exige un JWT válido (de correo, Google o Facebook).
  app.use('/api', exigirToken);
  app.use('/api/usuarios', crearRutasPersonas(contenedor.controladorPersonas));
  app.use('/api/telefonos', crearRutasTelefonos(contenedor.controladorTelefonos));
  app.use('/api/redes-sociales', crearRutasRedesSociales(contenedor.controladorRedesSociales));
  app.use('/api/perfiles-sociales', crearRutasPerfilesSociales(contenedor.controladorPerfilesSociales));

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return { app, contenedor };
}
