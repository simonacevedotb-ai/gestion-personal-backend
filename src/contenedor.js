// Punto único donde se crean y conectan las piezas del servicio (inyección de dependencias).
import { ClienteGestionHttp } from './clientes/ClienteGestionHttp.js';
import { ClienteConMedicion, ClienteConReintentos } from './clientes/decoradores.js';
import { entorno } from './config/entorno.js';
import { ControladorReportes } from './controladores/ControladorReportes.js';
import { FabricaGeneradoresReporte } from './reportes/FabricaGeneradoresReporte.js';
import { FachadaReportes } from './servicios/FachadaReportes.js';

export function crearContenedor() {
  // Decorator: el cliente HTTP envuelto en reintentos, y eso envuelto en medición de tiempos.
  const clienteGestion = new ClienteConMedicion(
    new ClienteConReintentos(new ClienteGestionHttp(entorno.gestion), {
      reintentos: entorno.gestion.reintentos,
    }),
  );

  const fachadaReportes = new FachadaReportes({
    clienteGestion,
    fabricaGeneradores: new FabricaGeneradoresReporte(),
    zonaHoraria: entorno.zonaHoraria,
  });

  return {
    clienteGestion,
    controladorReportes: new ControladorReportes(fachadaReportes),
  };
}
