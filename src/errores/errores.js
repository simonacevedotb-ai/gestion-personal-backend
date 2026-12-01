// Errores con código HTTP. Los servicios los lanzan y el manejador central
// (middleware/manejadorErrores.js) los convierte en { error, detalles }.
export class ErrorHttp extends Error {
  constructor(estado, mensaje, detalles = []) {
    super(mensaje);
    this.name = this.constructor.name;
    this.estado = estado;
    this.detalles = detalles;
  }
}

export class ErrorValidacion extends ErrorHttp {
  constructor(detalles, mensaje = 'Datos inválidos') {
    super(400, mensaje, detalles);
  }
}

export class ErrorSolicitud extends ErrorHttp {
  constructor(mensaje, detalles = []) {
    super(400, mensaje, detalles);
  }
}

export class ErrorNoAutorizado extends ErrorHttp {
  constructor(mensaje = 'No autorizado') {
    super(401, mensaje);
  }
}

export class ErrorProhibido extends ErrorHttp {
  constructor(mensaje) {
    super(403, mensaje);
  }
}

export class ErrorNoEncontrado extends ErrorHttp {
  constructor(mensaje = 'Recurso no encontrado') {
    super(404, mensaje);
  }
}

export class ErrorConflicto extends ErrorHttp {
  constructor(mensaje) {
    super(409, mensaje);
  }
}

// 502: el servicio externo respondió mal. 503: no respondió o no está configurado.
export class ErrorServicioExterno extends ErrorHttp {
  constructor(mensaje, estado = 503) {
    super(estado, mensaje);
  }
}

// Error del flujo OAuth: además del mensaje lleva un código corto (acceso_cancelado,
// correo_no_disponible...) que viaja a la app en la redirección.
export class ErrorOAuth extends ErrorHttp {
  constructor(codigo, mensaje, estado = 400) {
    super(estado, mensaje);
    this.codigo = codigo;
  }
}
