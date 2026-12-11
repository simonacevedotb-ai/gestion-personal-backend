// Lee y valida las variables de entorno una sola vez, al arrancar el servicio.
// En local se cargan desde .env con process.loadEnvFile (incluido en Node 20.12+,
// por eso no hace falta dotenv). En Render o Vercel vienen del panel.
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

function leerUrl(nombre, valorPorDefecto) {
  const valor = leer(nombre, valorPorDefecto);
  try {
    return new URL(valor).toString();
  } catch {
    throw new Error(`La variable ${nombre} no es una URL válida: "${valor}"`);
  }
}

// jsonwebtoken interpreta "3600" (texto) como milisegundos; lo pasamos a número de segundos.
function leerDuracionJwt(nombre, valorPorDefecto) {
  const valor = leer(nombre, valorPorDefecto);
  return /^\d+$/.test(valor) ? Number(valor) : valor;
}

const sinBarraFinal = (url) => url.replace(/\/+$/, '');

const puerto = leerEntero('PORT', leerEntero('SERVER_PORT', 3001));
const urlPublica = sinBarraFinal(
  leer('PUBLIC_URL', leer('RENDER_EXTERNAL_URL', `http://localhost:${puerto}`)),
);

export const entorno = Object.freeze({
  servicio: 'srv-autenticacion',
  puerto,
  esProduccion: leer('NODE_ENV') === 'production',
  urlPublica,
  corsOrigenes: leer('CORS_ORIGINS', '*'),
  baseDatos: Object.freeze({
    url: leerObligatoria('DATABASE_URL'),
    ssl: leerBooleano('DB_SSL', true),
    prepare: leerBooleano('DB_PREPARE', true),
    maxConexiones: leerEntero('DB_MAX_CONEXIONES', 5),
  }),
  jwt: Object.freeze({
    secreto: leerObligatoria('JWT_SECRET'),
    expiraEn: leerDuracionJwt('JWT_EXPIRES_IN', '2h'),
  }),
  appRedirectUrl: leerUrl('APP_REDIRECT_URL', `${urlPublica}/api/auth/oauth/resultado`),
  // A dónde vuelve OAuth cuando lo pide la app instalada en el celular (APK).
  appRedirectUrlMovil: leerUrl('APP_REDIRECT_URL_MOVIL', 'gestionpersonalapp://oauth'),
  google: Object.freeze({
    clientId: leer('GOOGLE_CLIENT_ID'),
    clientSecret: leer('GOOGLE_CLIENT_SECRET'),
  }),
  facebook: Object.freeze({
    appId: leer('FACEBOOK_APP_ID'),
    appSecret: leer('FACEBOOK_APP_SECRET'),
    versionGraph: leer('FACEBOOK_GRAPH_VERSION', 'v23.0'),
  }),
  emailjs: Object.freeze({
    serviceId: leer('EMAILJS_SERVICE_ID'),
    templateId: leer('EMAILJS_TEMPLATE_ID'),
    publicKey: leer('EMAILJS_PUBLIC_KEY'),
    privateKey: leer('EMAILJS_PRIVATE_KEY'),
  }),
});
