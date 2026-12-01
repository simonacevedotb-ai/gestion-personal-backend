// Cadenas de validación de cada campo del modelo de gestión de personal.
// Los tamaños máximos coinciden con las columnas de parametrization/02_personal_management.sql.
import { entorno } from '../config/entorno.js';
import {
  crearCadena,
  ReglaBooleano,
  ReglaEnteroPositivo,
  ReglaFechaNoFutura,
  ReglaFechaReal,
  ReglaLista,
  ReglaLongitud,
  ReglaObligatorio,
  ReglaOpcional,
  ReglaPatron,
  ReglaTexto,
  ReglaUrl,
} from './reglas.js';

export const TIPOS_TELEFONO = Object.freeze(['Celular', 'Fijo', 'Trabajo', 'Otro']);

// Fecha de hoy (AAAA-MM-DD) en la zona horaria configurada (Colombia por defecto).
export const fechaHoy = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: entorno.zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

const texto = (minimo, maximo) =>
  crearCadena(new ReglaObligatorio(), new ReglaTexto(), new ReglaLongitud({ minimo, maximo }));

export const cadenas = Object.freeze({
  nombreCompleto: texto(3, 100),
  ciudad: texto(2, 60),
  fechaNacimiento: crearCadena(
    new ReglaObligatorio(),
    new ReglaTexto(),
    new ReglaFechaReal(),
    new ReglaFechaNoFutura(fechaHoy),
  ),
  numero: crearCadena(
    new ReglaObligatorio(),
    new ReglaTexto(),
    new ReglaPatron(/^\+?\d{7,15}$/, 'El campo {campo} debe tener entre 7 y 15 dígitos (puede iniciar con +)'),
  ),
  tipo: crearCadena(new ReglaObligatorio(), new ReglaTexto(), new ReglaLista(TIPOS_TELEFONO)),
  activo: crearCadena(new ReglaOpcional(), new ReglaBooleano()),
  nombreRed: texto(2, 45),
  urlPerfil: crearCadena(
    new ReglaObligatorio(),
    new ReglaTexto(),
    new ReglaLongitud({ maximo: 255 }),
    new ReglaUrl(),
  ),
  identificador: crearCadena(new ReglaObligatorio(), new ReglaEnteroPositivo()),
});

export const normalizarTexto = (valor) =>
  typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : valor;
