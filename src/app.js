import cors from 'cors';
import express from 'express';
import { entorno } from './config/entorno.js';
import { crearContenedor } from './contenedor.js';
import { manejadorErrores } from './middleware/manejadorErrores.js';
import { rutaNoEncontrada } from './middleware/rutaNoEncontrada.js';
import { crearRutasReportes } from './rutas/rutasReportes.js';
import { Logger } from './utilidades/logger.js';

const origenesCors = (valor) =>
  valor === '*' ? '*' : valor.split(',').map((origen) => origen.trim()).filter(Boolean);

export function crearApp() {
  const contenedor = crearContenedor();
  const logger = Logger.obtenerInstancia();
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  // exposedHeaders: permite que un cliente web lea el nombre del archivo descargado.
  app.use(cors({ origin: origenesCors(entorno.corsOrigenes), exposedHeaders: ['Content-Disposition'] }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (req, res) => {
    res.json({
      servicio: entorno.servicio,
      estado: 'activo',
      mensaje: 'Microservicio de reportes funcionando',
      fecha: new Date().toISOString(),
    });
  });

  // Comprueba que srv-gestion responda (útil para despertarlo antes de la revisión).
  app.get('/salud', async (req, res) => {
    try {
      const ok = await contenedor.clienteGestion.comprobar();
      if (!ok) throw new Error('srv-gestion respondió con error');
      res.json({ servicio: entorno.servicio, gestion: 'disponible' });
    } catch (error) {
      logger.advertencia('srv-gestion no responde', { motivo: error.message });
      res.status(503).json({ error: 'El servicio de gestión de personal no responde', detalles: [] });
    }
  });

  app.use('/api/reportes', crearRutasReportes(contenedor.controladorReportes));

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return { app, contenedor };
}
