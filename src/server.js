// Punto de entrada: npm start → node src/server.js
// entorno.js se importa primero para cargar el .env antes que todo lo demás.
import { entorno } from './config/entorno.js';
import { crearApp } from './app.js';
import { Logger } from './utilidades/logger.js';

const logger = Logger.obtenerInstancia();
const { app, contenedor } = crearApp();

const servidor = app.listen(entorno.puerto, () => {
  logger.info(`${entorno.servicio} escuchando en el puerto ${entorno.puerto}`, {
    urlPublica: entorno.urlPublica,
  });
});

// Un error que se escape de una petición se registra, pero no tumba el servicio.
process.on('unhandledRejection', (motivo) => {
  logger.error('Promesa rechazada sin manejar', { motivo: motivo instanceof Error ? motivo : String(motivo) });
});
process.on('uncaughtException', (error) => {
  logger.error('Excepción no capturada', { error });
});

// Render envía SIGTERM al redesplegar: se cierran las conexiones con orden.
async function apagar(senal) {
  logger.info(`Recibida ${senal}, cerrando el servicio`);
  servidor.close(async () => {
    try {
      await contenedor.baseDatos.cerrar();
    } finally {
      process.exit(0);
    }
  });
  setTimeout(() => process.exit(0), 10_000).unref();
}
process.on('SIGTERM', () => apagar('SIGTERM'));
process.on('SIGINT', () => apagar('SIGINT'));
