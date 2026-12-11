// Punto único donde se crean y conectan las piezas del servicio (inyección de dependencias).
// Cada clase recibe lo que necesita por el constructor, lo que deja ver de un vistazo
// cómo se relacionan las capas y facilita reemplazar piezas en pruebas.
import { BaseDatos } from './config/baseDatos.js';
import { entorno } from './config/entorno.js';
import { ControladorAutenticacion } from './controladores/ControladorAutenticacion.js';
import { ControladorOAuth } from './controladores/ControladorOAuth.js';
import { BusEventos, EVENTOS } from './eventos/BusEventos.js';
import { AuditorEventos } from './eventos/observadores/AuditorEventos.js';
import { NotificadorCorreo } from './eventos/observadores/NotificadorCorreo.js';
import { crearMiddlewareToken } from './middleware/exigirToken.js';
import { RepositorioCuentas } from './modelos/repositorios/RepositorioCuentas.js';
import { RepositorioIdentidades } from './modelos/repositorios/RepositorioIdentidades.js';
import { RepositorioOAuth } from './modelos/repositorios/RepositorioOAuth.js';
import { RepositorioVerificaciones } from './modelos/repositorios/RepositorioVerificaciones.js';
import { ClienteEmailJs } from './servicios/correo/ClienteEmailJs.js';
import { FabricaEstrategiasOAuth } from './servicios/oauth/FabricaEstrategiasOAuth.js';
import { ServicioOAuth } from './servicios/oauth/ServicioOAuth.js';
import { ServicioAutenticacion } from './servicios/ServicioAutenticacion.js';
import { ServicioSesion } from './servicios/ServicioSesion.js';
import { ServicioVerificacion } from './servicios/ServicioVerificacion.js';

export function crearContenedor() {
  const baseDatos = BaseDatos.obtenerInstancia();
  const { sql } = baseDatos;

  // Modelos (repositorios)
  const repositorioCuentas = new RepositorioCuentas(sql);
  const repositorioIdentidades = new RepositorioIdentidades(sql);
  const repositorioVerificaciones = new RepositorioVerificaciones(sql);
  const repositorioOAuth = new RepositorioOAuth(sql);

  // Observer: quién reacciona a cada evento
  const busEventos = new BusEventos();
  const notificadorCorreo = new NotificadorCorreo(
    new ClienteEmailJs(entorno.emailjs, { esProduccion: entorno.esProduccion }),
  );
  const auditor = new AuditorEventos();
  busEventos.suscribir(EVENTOS.CUENTA_REGISTRADA, notificadorCorreo);
  busEventos.suscribir(EVENTOS.VERIFICACION_REENVIADA, notificadorCorreo);
  for (const evento of Object.values(EVENTOS)) busEventos.suscribir(evento, auditor);

  // Servicios
  const servicioSesion = new ServicioSesion(entorno.jwt);
  const servicioVerificacion = new ServicioVerificacion({
    repositorioVerificaciones,
    urlPublica: entorno.urlPublica,
  });
  const servicioAutenticacion = new ServicioAutenticacion({
    repositorioCuentas,
    repositorioIdentidades,
    servicioVerificacion,
    servicioSesion,
    busEventos,
  });
  const servicioOAuth = new ServicioOAuth({
    fabricaEstrategias: new FabricaEstrategiasOAuth({
      urlPublica: entorno.urlPublica,
      google: entorno.google,
      facebook: entorno.facebook,
    }),
    baseDatos,
    repositorioCuentas,
    repositorioIdentidades,
    repositorioVerificaciones,
    repositorioOAuth,
    servicioSesion,
    busEventos,
  });

  // Controladores y middleware
  return {
    baseDatos,
    exigirToken: crearMiddlewareToken(servicioSesion),
    controladorAutenticacion: new ControladorAutenticacion(servicioAutenticacion),
    controladorOAuth: new ControladorOAuth(servicioOAuth, {
      appRedirectUrl: entorno.appRedirectUrl,
      appRedirectUrlMovil: entorno.appRedirectUrlMovil,
    }),
  };
}
