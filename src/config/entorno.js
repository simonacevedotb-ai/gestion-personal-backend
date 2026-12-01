// Lee y valida las variables de entorno una sola vez, al arrancar el servicio.
// En local se cargan desde .env con process.loadEnvFile (incluido en Node 20.12+);
// en Render o Vercel vienen del panel.
import { existsSync } from 'node:fs';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

function leer(nombre, valorPorDefecto = undefined) {
  const valor = process.env[nombre];
  if (valor === undefined || valor.trim() === '') return valorPorDefecto;
  return valor.trim();
}

function leerObligatoria(nombre) {
  const valor = leer(nombre);
  if (valor === undefined) {
    throw new Error(
      `Falta la variable de entorno obligatoria ${nombre}. Revise el archivo .env o el panel de la plataforma.`,
    );
  }
  return valor;
}

function leerBooleano(nombre, valorPorDefecto) {
  const valor = leer(nombre);
  if (valor === undefined) return valorPorDefecto;
  return ['true', '1', 'si', 'sí', 'yes'].includes(valor.toLowerCase());
}

function leerEntero(nombre, valorPorDefecto) {
  const valor = Number.parseInt(leer(nombre, ''), 10);
  return Number.isInteger(valor) && valor > 0 ? valor : valorPorDefecto;
}

export const entorno = Object.freeze({
  servicio: 'srv-gestion',
  puerto: leerEntero('PORT', leerEntero('SERVER_PORT', 3000)),
  esProduccion: leer('NODE_ENV') === 'production',
  corsOrigenes: leer('CORS_ORIGINS', '*'),
  zonaHoraria: leer('ZONA_HORARIA', 'America/Bogota'),
  baseDatos: Object.freeze({
    url: leerObligatoria('DATABASE_URL'),
    ssl: leerBooleano('DB_SSL', true),
    prepare: leerBooleano('DB_PREPARE', true),
    maxConexiones: leerEntero('DB_MAX_CONEXIONES', 5),
  }),
  jwt: Object.freeze({
    secreto: leerObligatoria('JWT_SECRET'),
  }),
});
