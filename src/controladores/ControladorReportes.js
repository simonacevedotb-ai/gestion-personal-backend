// Controlador de reportes: pide el archivo a la fachada y lo envía como descarga.
export class ControladorReportes {
  #fachada;

  constructor(fachadaReportes) {
    this.#fachada = fachadaReportes;
  }

  descargarPersonas = async (req, res, next) => {
    try {
      const reporte = await this.#fachada.generarReportePersonas({
        token: req.token,
        correoSolicitante: req.cuenta.correo,
      });
      res
        .status(200)
        .set({
          'Content-Type': reporte.tipoContenido,
          'Content-Disposition': `attachment; filename="${reporte.nombreArchivo}"`,
          'Content-Length': String(reporte.contenido.length),
          'Cache-Control': 'no-store',
        })
        .end(reporte.contenido);
    } catch (error) {
      next(error);
    }
  };
}
