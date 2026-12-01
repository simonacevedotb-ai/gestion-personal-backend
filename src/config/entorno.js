// Lee y valida las variables de entorno una sola vez, al arrancar el servicio.
// En local se cargan desde .env con process.loadEnvFile (incluido en Node 20.12+);
// en Render o Vercel vienen del panel.
// Este servicio NO tiene base de datos: pide los datos a srv-gestion por HTTPS.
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

function leerEntero(nombre, valorPorDefecto, { minimo = 1 } = {}) {
  const valor = Number.parseInt(leer(nombre, ''), 10);
  return Number.isInteger(valor) && valor >= minimo ? valor : valorPorDefecto;
}

function leerUrlBase(nombre) {
  const valor = leerObligatoria(nombre);
  try {
    return new URL(valor).toString().replace(/\/+$/, '');
  } catch {
    throw new Error(`La variable ${nombre} no es una URL válida: "${valor}"`);
  }
}

export const entorno = Object.freeze({
  servicio: 'srv-reportes',
  puerto: leerEntero('PORT', leerEntero('SERVER_PORT', 3002)),
  esProduccion: leer('NODE_ENV') === 'production',
  corsOrigenes: leer('CORS_ORIGINS', '*'),
  zonaHoraria: leer('ZONA_HORARIA', 'America/Bogota'),
  jwt: Object.freeze({
    secreto: leerObligatoria('JWT_SECRET'),
  }),
  gestion: Object.freeze({
    // Dirección pública de srv-gestion, por ejemplo https://srv-gestion-xxxx.onrender.com
    urlBase: leerUrlBase('GESTION_URL'),
    // Render gratuito tarda cerca de 1 minuto en despertar un servicio suspendido.
    tiempoLimiteMs: leerEntero('GESTION_TIMEOUT_MS', 75_000),
    reintentos: leerEntero('GESTION_REINTENTOS', 1, { minimo: 0 }),
  }),
});
