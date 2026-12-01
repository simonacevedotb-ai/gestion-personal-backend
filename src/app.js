import cors from 'cors';
import express from 'express';
import { entorno } from './config/entorno.js';
import { crearContenedor } from './contenedor.js';
import { manejadorErrores } from './middleware/manejadorErrores.js';
import { rutaNoEncontrada } from './middleware/rutaNoEncontrada.js';
import { crearRutasAutenticacion } from './rutas/rutasAutenticacion.js';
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

  // Confirma que el servicio está activo (Render lo usa para saber si despertó).
  app.get('/', (req, res) => {
    res.json({
      servicio: entorno.servicio,
      estado: 'activo',
      mensaje: 'Microservicio de autenticación funcionando',
      fecha: new Date().toISOString(),
    });
  });

  // Además comprueba la conexión con la base de datos.
  app.get('/salud', async (req, res) => {
    try {
      await contenedor.baseDatos.comprobarConexion();
      res.json({ servicio: entorno.servicio, baseDatos: 'conectada' });
    } catch (error) {
      logger.error('La base de datos no responde', { error });
      res.status(503).json({ error: 'La base de datos no está disponible', detalles: [] });
    }
  });

  app.use('/api/auth', crearRutasAutenticacion(contenedor));

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return { app, contenedor };
}
