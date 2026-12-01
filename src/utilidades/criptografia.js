// Funciones de seguridad con el módulo crypto de Node (sin dependencias externas).
import {
  createHash,
  randomBytes,
  randomInt,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const LONGITUD_CLAVE = 64;

// Contraseñas: crypto.scrypt con una sal aleatoria por cuenta.
// Se guarda "scrypt$<sal>$<hash>"; la contraseña en texto plano nunca se almacena.
export async function hashearContrasena(contrasena) {
  const sal = randomBytes(16);
  const derivada = await scryptAsync(contrasena.normalize('NFKC'), sal, LONGITUD_CLAVE);
  return `scrypt$${sal.toString('hex')}$${derivada.toString('hex')}`;
}

export async function compararContrasena(contrasena, almacenado) {
  const [algoritmo, salHex, hashHex] = String(almacenado).split('$');
  if (algoritmo !== 'scrypt' || !salHex || !hashHex) return false;
  const esperado = Buffer.from(hashHex, 'hex');
  const derivada = await scryptAsync(
    contrasena.normalize('NFKC'),
    Buffer.from(salHex, 'hex'),
    esperado.length,
  );
  return derivada.length === esperado.length && timingSafeEqual(derivada, esperado);
}

// Código de 6 dígitos para verificar el correo (randomInt usa una fuente criptográfica).
export const generarCodigoNumerico = () => randomInt(0, 1_000_000).toString().padStart(6, '0');

// Token aleatorio apto para URL (enlace de verificación, state y código OAuth).
export const generarTokenSeguro = (bytes = 32) => randomBytes(bytes).toString('base64url');

export const generarSal = () => randomBytes(16).toString('hex');

export const sha256 = (texto) => createHash('sha256').update(String(texto)).digest('hex');

// El código de 6 dígitos se guarda con sal propia para que el hash no se pueda
// buscar en una tabla precalculada.
export const hashConSal = (texto, sal) => sha256(`${sal}:${texto}`);

// Comparación en tiempo constante: no revela cuántos caracteres coinciden.
export function compararHashes(a, b) {
  const bufferA = Buffer.from(String(a));
  const bufferB = Buffer.from(String(b));
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}
