// Estrategia OAuth 2.0 (Authorization Code) para Google.
// Documentación: https://developers.google.com/identity/protocols/oauth2/web-server
import { AdaptadorPerfilGoogle } from './adaptadores.js';
import { EstrategiaOAuth } from './EstrategiaOAuth.js';

const URL_AUTORIZACION = 'https://accounts.google.com/o/oauth2/v2/auth';
const URL_TOKEN = 'https://oauth2.googleapis.com/token';
const URL_PERFIL = 'https://openidconnect.googleapis.com/v1/userinfo';

export class EstrategiaGoogle extends EstrategiaOAuth {
  #clientId;
  #clientSecret;

  constructor({ clientId, clientSecret, urlRetorno }) {
    super({ urlRetorno });
    this.#clientId = clientId;
    this.#clientSecret = clientSecret;
  }

  get nombre() {
    return 'google';
  }

  estaConfigurada() {
    return Boolean(this.#clientId && this.#clientSecret);
  }

  construirUrlAutorizacion(estado) {
    const url = new URL(URL_AUTORIZACION);
    url.search = new URLSearchParams({
      client_id: this.#clientId,
      redirect_uri: this.urlRetorno,
      response_type: 'code',
      scope: 'openid email profile',
      state: estado,
      prompt: 'select_account',
    }).toString();
    return url.toString();
  }

  async obtenerPerfil(codigo) {
    // 1) El code se cambia por un access token (el client secret solo viaja servidor a servidor).
    const tokens = await this.pedirJson(URL_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: codigo,
        client_id: this.#clientId,
        client_secret: this.#clientSecret,
        redirect_uri: this.urlRetorno,
        grant_type: 'authorization_code',
      }),
    });

    // 2) Con el access token se pide el perfil de la persona.
    const perfil = await this.pedirJson(URL_PERFIL, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    return new AdaptadorPerfilGoogle(perfil);
  }
}
