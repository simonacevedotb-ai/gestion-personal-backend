// Controlador del ingreso por correo: traduce HTTP ↔ servicio.
// Lee req, llama al servicio y responde; los errores pasan al manejador central con next().

export class ControladorAutenticacion {
  #servicio;

  constructor(servicioAutenticacion) {
    this.#servicio = servicioAutenticacion;
  }

  registrar = async (req, res, next) => {
    try {
      const resultado = await this.#servicio.registrar(req.body);
      res.status(201).json(resultado);
    } catch (error) {
      next(error);
    }
  };

  verificarConCodigo = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.verificarConCodigo(req.body));
    } catch (error) {
      next(error);
    }
  };

  verificarConEnlace = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.verificarConEnlace(req.query));
    } catch (error) {
      next(error);
    }
  };

  reenviarVerificacion = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.reenviarVerificacion(req.body));
    } catch (error) {
      next(error);
    }
  };

  iniciarSesion = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.iniciarSesion(req.body));
    } catch (error) {
      next(error);
    }
  };

  perfil = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.obtenerPerfil(req.cuenta.id));
    } catch (error) {
      next(error);
    }
  };
}
