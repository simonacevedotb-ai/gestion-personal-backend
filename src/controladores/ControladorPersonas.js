// Controlador de personas: HTTP ↔ servicio. Los ids de la ruta ya llegan validados.
export class ControladorPersonas {
  #servicio;

  constructor(servicioPersonas) {
    this.#servicio = servicioPersonas;
  }

  listar = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.listar());
    } catch (error) {
      next(error);
    }
  };

  listarConDetalle = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.listarConDetalle());
    } catch (error) {
      next(error);
    }
  };

  obtener = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.obtenerDetalle(Number(req.params.id)));
    } catch (error) {
      next(error);
    }
  };

  crear = async (req, res, next) => {
    try {
      res.status(201).json(await this.#servicio.crear(req.body));
    } catch (error) {
      next(error);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.actualizar(Number(req.params.id), req.body));
    } catch (error) {
      next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      await this.#servicio.eliminar(Number(req.params.id));
      res.status(200).json({ mensaje: 'Persona eliminada' });
    } catch (error) {
      next(error);
    }
  };
}
