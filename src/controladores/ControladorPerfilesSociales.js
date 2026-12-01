export class ControladorPerfilesSociales {
  #servicio;

  constructor(servicioPerfilesSociales) {
    this.#servicio = servicioPerfilesSociales;
  }

  listar = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.listar());
    } catch (error) {
      next(error);
    }
  };

  listarPorUsuario = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.listarPorUsuario(Number(req.params.usuarioId)));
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
      const { redSocialId, usuarioId } = req.params;
      res.status(200).json(
        await this.#servicio.actualizar(Number(redSocialId), Number(usuarioId), req.body),
      );
    } catch (error) {
      next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      const { redSocialId, usuarioId } = req.params;
      await this.#servicio.eliminar(Number(redSocialId), Number(usuarioId));
      res.status(200).json({ mensaje: 'Perfil social eliminado' });
    } catch (error) {
      next(error);
    }
  };
}
