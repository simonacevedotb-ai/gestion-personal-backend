// Cadenas de validación de cada dato que recibe el servicio.
// Los tamaños máximos coinciden con las columnas de parametrization/01_authentication.sql.
import {
  crearCadena,
  ReglaContrasenaSegura,
  ReglaCorreo,
  ReglaLongitud,
  ReglaObligatorio,
  ReglaPatron,
  ReglaTexto,
} from './reglas.js';

const PATRON_TOKEN = /^[A-Za-z0-9_-]{20,200}$/;

export const normalizarCorreo = (valor) =>
  typeof valor === 'string' ? valor.trim().toLowerCase() : valor;

export const normalizarTexto = (valor) =>
  typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : valor;

const cadenaCorreo = () =>
  crearCadena(
    new ReglaObligatorio(),
    new ReglaTexto(),
    new ReglaLongitud({ maximo: 254 }),
    new ReglaCorreo(),
  );

const cadenaNombre = () =>
  crearCadena(
    new ReglaObligatorio(),
    new ReglaTexto(),
    new ReglaLongitud({ minimo: 2, maximo: 100 }),
  );

export const reglasCuenta = Object.freeze({
  correo: cadenaCorreo(),
  nombre: cadenaNombre(),
});

export const esquemaRegistro = Object.freeze({
  correo: cadenaCorreo(),
  password: crearCadena(new ReglaObligatorio(), new ReglaTexto(), new ReglaContrasenaSegura()),
  nombre: cadenaNombre(),
});

export const esquemaLogin = Object.freeze({
  correo: cadenaCorreo(),
  password: crearCadena(
    new ReglaObligatorio(),
    new ReglaTexto(),
    new ReglaLongitud({ maximo: 128 }),
  ),
});

export const esquemaCorreo = Object.freeze({
  correo: cadenaCorreo(),
});

export const esquemaVerificarCodigo = Object.freeze({
  correo: cadenaCorreo(),
  codigo: crearCadena(
    new ReglaObligatorio(),
    new ReglaTexto(),
    new ReglaPatron(/^\d{6}$/, 'El campo {campo} debe tener 6 dígitos'),
  ),
});

export const esquemaTokenVerificacion = Object.freeze({
  token: crearCadena(
    new ReglaObligatorio(),
    new ReglaTexto(),
    new ReglaPatron(PATRON_TOKEN, 'El campo {campo} no tiene un formato válido'),
  ),
});

export const esquemaCodigoOAuth = Object.freeze({
  codigo: crearCadena(
    new ReglaObligatorio(),
    new ReglaTexto(),
    new ReglaPatron(PATRON_TOKEN, 'El campo {campo} no tiene un formato válido'),
  ),
});
