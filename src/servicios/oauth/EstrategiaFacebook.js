// Estrategia OAuth 2.0 (Authorization Code) para Facebook Login.
// Documentación: https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow
import { createHmac } from 'node:crypto';
import { AdaptadorPerfilFacebook } from './adaptadores.js';
import { EstrategiaOAuth } from './EstrategiaOAuth.js';

export class EstrategiaFacebook extends EstrategiaOAuth {
  #appId;
  #appSecret;
  #version;

  constructor({ appId, appSecret, versionGraph, urlRetorno }) {
    super({ urlRetorno });
    this.#appId = appId;
    this.#appSecret = appSecret;
    this.#version = versionGraph;
  }

  get nombre() {
    return 'facebook';
  }

  estaConfigurada() {
    return Boolean(this.#appId && this.#appSecret);
  }

  construirUrlAutorizacion(estado) {
    const url = new URL(`https://www.facebook.com/${this.#version}/dialog/oauth`);
    url.search = new URLSearchParams({
      client_id: this.#appId,
      redirect_uri: this.urlRetorno,
      response_type: 'code',
      scope: 'email,public_profile',
      state: estado,
    }).toString();
    return url.toString();
  }

  async obtenerPerfil(codigo) {
    const urlToken = new URL(`https://graph.facebook.com/${this.#version}/oauth/access_token`);
    urlToken.search = new URLSearchParams({
      client_id: this.#appId,
      client_secret: this.#appSecret,
      redirect_uri: this.urlRetorno,
      code: codigo,
    }).toString();
    const tokens = await this.pedirJson(urlToken);

    // appsecret_proof demuestra que la petición sale del servidor que conoce el secreto.
    const prueba = createHmac('sha256', this.#appSecret).update(tokens.access_token).digest('hex');
    const urlPerfil = new URL(`https://graph.facebook.com/${this.#version}/me`);
    urlPerfil.search = new URLSearchParams({
      fields: 'id,name,email',
      access_token: tokens.access_token,
      appsecret_proof: prueba,
    }).toString();
    const perfil = await this.pedirJson(urlPerfil);

    return new AdaptadorPerfilFacebook(perfil);
  }
}
