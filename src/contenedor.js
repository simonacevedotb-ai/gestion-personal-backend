// Punto único donde se crean y conectan las piezas del servicio (inyección de dependencias).
import { BaseDatos } from './config/baseDatos.js';
import { ControladorPerfilesSociales } from './controladores/ControladorPerfilesSociales.js';
import { ControladorPersonas } from './controladores/ControladorPersonas.js';
import { ControladorRedesSociales } from './controladores/ControladorRedesSociales.js';
import { ControladorTelefonos } from './controladores/ControladorTelefonos.js';
import { RepositorioPerfilesSociales } from './modelos/repositorios/RepositorioPerfilesSociales.js';
import { RepositorioPersonas } from './modelos/repositorios/RepositorioPersonas.js';
import { RepositorioRedesSociales } from './modelos/repositorios/RepositorioRedesSociales.js';
import { RepositorioTelefonos } from './modelos/repositorios/RepositorioTelefonos.js';
import { ServicioPerfilesSociales } from './servicios/ServicioPerfilesSociales.js';
import { ServicioPersonas } from './servicios/ServicioPersonas.js';
import { ServicioRedesSociales } from './servicios/ServicioRedesSociales.js';
import { ServicioTelefonos } from './servicios/ServicioTelefonos.js';

export function crearContenedor() {
  const baseDatos = BaseDatos.obtenerInstancia();
  const { sql } = baseDatos;

  const repositorios = {
    repositorioPersonas: new RepositorioPersonas(sql),
    repositorioTelefonos: new RepositorioTelefonos(sql),
    repositorioRedesSociales: new RepositorioRedesSociales(sql),
    repositorioPerfilesSociales: new RepositorioPerfilesSociales(sql),
  };

  return {
    baseDatos,
    controladorPersonas: new ControladorPersonas(new ServicioPersonas(repositorios)),
    controladorTelefonos: new ControladorTelefonos(new ServicioTelefonos(repositorios)),
    controladorRedesSociales: new ControladorRedesSociales(new ServicioRedesSociales(repositorios)),
    controladorPerfilesSociales: new ControladorPerfilesSociales(
      new ServicioPerfilesSociales(repositorios),
    ),
  };
}
