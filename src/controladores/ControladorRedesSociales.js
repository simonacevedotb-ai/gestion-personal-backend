export class ControladorRedesSociales {
  #servicio;

  constructor(servicioRedesSociales) {
    this.#servicio = servicioRedesSociales;
  }

  listar = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.listar());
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
      res.status(200).json({ mensaje: 'Red social eliminada' });
    } catch (error) {
      next(error);
    }
  };
}
