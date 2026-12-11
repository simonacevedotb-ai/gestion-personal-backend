// Controlador de OAuth 2.0. Las rutas de inicio y callback responden con redirecciones;
// el resto responde JSON como el resto de la API.
import { ErrorOAuth } from '../errores/errores.js';
import { sha256 } from '../utilidades/criptografia.js';
import { Logger } from '../utilidades/logger.js';
import { MARCA_MOVIL } from '../servicios/oauth/ServicioOAuth.js';
import { paginaResultadoOAuth } from '../vistas/paginaResultadoOAuth.js';

const logger = Logger.obtenerInstancia();

// Facebook puede llamar varias veces seguidas al callback con la MISMA dirección
// (mismo state y mismo code). Solo la primera llamada puede usar el state; sin esto,
// las repetidas terminaban en "estado_invalido" y esa página de error tapaba la buena.
// Por eso, durante 2 minutos, una petición idéntica recibe la misma respuesta.
const VIGENCIA_RESPUESTA_CALLBACK_MS = 2 * 60 * 1000;

export class ControladorOAuth {
  #servicio;
  #appRedirectUrl;
  #appRedirectUrlMovil;
  #respuestasCallback = new Map(); // huella de la petición → { destino: Promise<string>, vence }

  constructor(servicioOAuth, { appRedirectUrl, appRedirectUrlMovil }) {
    this.#servicio = servicioOAuth;
    this.#appRedirectUrl = appRedirectUrl;
    this.#appRedirectUrlMovil = appRedirectUrlMovil ?? appRedirectUrl;
  }

  // GET /api/auth/google y /api/auth/facebook (con ?app=movil desde el APK)
  iniciar = (proveedor) => async (req, res, next) => {
    try {
      const movil = req.query.app === 'movil';
      const urlProveedor = await this.#servicio.iniciar(proveedor, { movil });
      res.redirect(302, urlProveedor);
    } catch (error) {
      next(error);
    }
  };

  // GET /api/auth/google/callback y /api/auth/facebook/callback
  // Siempre termina en APP_REDIRECT_URL: con ?codigo=... si salió bien o con
  // ?error=...&mensaje=... si la persona canceló o algo falló.
  callback = (proveedor) => async (req, res) => {
    const { state, code, error } = req.query;
    const texto = (valor) => (typeof valor === 'string' ? valor : '');

    // Sin state no hay nada que repetir: se procesa normal (y fallará con estado_invalido).
    if (!texto(state)) return res.redirect(302, await this.#resolverCallback(proveedor, req.query));

    this.#limpiarRespuestasVencidas();
    const huella = sha256([proveedor, texto(state), texto(code), texto(error)].join('\n'));
    let guardada = this.#respuestasCallback.get(huella);
    if (guardada) {
      logger.info('Callback de OAuth repetido: se devuelve la misma respuesta', { proveedor });
    } else {
      // Se guarda la promesa (no el resultado) para que una repetición que llegue
      // mientras la primera todavía se procesa espere esa misma respuesta.
      guardada = {
        destino: this.#resolverCallback(proveedor, req.query),
        vence: Date.now() + VIGENCIA_RESPUESTA_CALLBACK_MS,
      };
      this.#respuestasCallback.set(huella, guardada);
    }
    res.redirect(302, await guardada.destino);
  };

  // Procesa el callback y devuelve la URL de la app con ?codigo=... o con ?error=...&mensaje=...
  // Nunca lanza: cualquier error se convierte en la URL de error.
  async #resolverCallback(proveedor, consulta) {
    const movil = typeof consulta?.state === 'string' && consulta.state.endsWith(MARCA_MOVIL);
    try {
      const codigo = await this.#servicio.procesarCallback(proveedor, consulta);
      return this.#urlApp({ codigo }, movil);
    } catch (error) {
      const conocido = error instanceof ErrorOAuth || error?.estado < 500;
      if (!conocido) logger.error('Falló el callback de OAuth', { proveedor, error });
      return this.#urlApp(
        {
          error: error instanceof ErrorOAuth ? error.codigo : conocido ? 'solicitud_invalida' : 'error_interno',
          mensaje: conocido ? error.message : 'No fue posible iniciar sesión. Intente de nuevo.',
        },
        movil,
      );
    }
  }

  #limpiarRespuestasVencidas() {
    const ahora = Date.now();
    for (const [huella, { vence }] of this.#respuestasCallback) {
      if (vence <= ahora) this.#respuestasCallback.delete(huella);
    }
  }

  // POST /api/auth/oauth/token { codigo }
  canjearCodigo = async (req, res, next) => {
    try {
      res.status(200).json(await this.#servicio.canjearCodigo(req.body));
    } catch (error) {
      next(error);
    }
  };

  // GET /api/auth/oauth/resultado?codigo=... — para probar desde el navegador sin la app.
  mostrarResultado = (req, res) => {
    const { codigo, error, mensaje } = req.query;
    const textoError = typeof error === 'string' ? error : null;
    const textoCodigo = typeof codigo === 'string' ? codigo : null;

    if (textoError || !textoCodigo) {
      const cuerpo = {
        error: typeof mensaje === 'string' ? mensaje : 'No se recibió un código de inicio de sesión',
        detalles: textoError ? [{ codigo: textoError }] : [],
      };
      return res.status(400).format({
        html: () => res.send(paginaResultadoOAuth({ error: cuerpo.error, codigoError: textoError })),
        default: () => res.json(cuerpo),
      });
    }

    return res.status(200).format({
      html: () => res.send(paginaResultadoOAuth({ codigo: textoCodigo })),
      default: () =>
        res.json({
          codigo: textoCodigo,
          mensaje: 'Envíe este código a POST /api/auth/oauth/token antes de 5 minutos para recibir el JWT.',
        }),
    });
  };

  #urlApp(parametros, movil = false) {
    const url = new URL(movil ? this.#appRedirectUrlMovil : this.#appRedirectUrl);
    for (const [clave, valor] of Object.entries(parametros)) url.searchParams.set(clave, valor);
    return url.toString();
  }
}
