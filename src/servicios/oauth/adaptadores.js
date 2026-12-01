// Patrón Adapter: Google y Facebook devuelven el perfil con formatos distintos
//   Google:   { sub, email, email_verified, name }
//   Facebook: { id, email, name }            (email puede no venir)
// Cada adaptador envuelve la respuesta original y expone la MISMA interfaz:
//   proveedor, idExterno, correo, nombre, correoVerificado
// Así ServicioOAuth crea o vincula la cuenta sin saber de qué proveedor viene.

const limpiarCorreo = (valor) =>
  typeof valor === 'string' && valor.trim() !== '' ? valor.trim().toLowerCase() : null;

// Nombre de máximo 100 caracteres (tamaño de la columna); si no viene, se usa el correo.
function limpiarNombre(nombre, correo) {
  const texto = typeof nombre === 'string' ? nombre.trim().replace(/\s+/g, ' ') : '';
  if (texto.length >= 2) return texto.slice(0, 100);
  return correo ? correo.split('@')[0].slice(0, 100) : 'Usuario';
}

export class AdaptadorPerfilGoogle {
  #datos;

  constructor(datosGoogle) {
    this.#datos = datosGoogle ?? {};
  }

  get proveedor() {
    return 'google';
  }

  get idExterno() {
    return String(this.#datos.sub ?? '');
  }

  get correo() {
    return limpiarCorreo(this.#datos.email);
  }

  get nombre() {
    return limpiarNombre(this.#datos.name, this.correo);
  }

  // Google indica si confirmó que la persona es dueña del correo.
  get correoVerificado() {
    return this.#datos.email_verified === true || this.#datos.email_verified === 'true';
  }
}

export class AdaptadorPerfilFacebook {
  #datos;

  constructor(datosFacebook) {
    this.#datos = datosFacebook ?? {};
  }

  get proveedor() {
    return 'facebook';
  }

  get idExterno() {
    return String(this.#datos.id ?? '');
  }

  // Puede ser null: cuentas creadas con teléfono o personas que no dieron el permiso.
  get correo() {
    return limpiarCorreo(this.#datos.email);
  }

  get nombre() {
    return limpiarNombre(this.#datos.name, this.correo);
  }

  // Facebook solo entrega correos que la persona ya confirmó.
  get correoVerificado() {
    return this.correo !== null;
  }
}
