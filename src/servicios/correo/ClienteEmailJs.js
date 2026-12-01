// Envío de correos con EmailJS desde el backend (paquete @emailjs/nodejs).
// EmailJS trabaja por HTTPS, así que no le afecta el bloqueo de SMTP de Render.
// Los identificadores y las claves solo existen en variables de entorno.
import emailjs from '@emailjs/nodejs';
import { ErrorServicioExterno } from '../../errores/errores.js';
import { Logger } from '../../utilidades/logger.js';

export class ClienteEmailJs {
  #config;
  #esProduccion;
  #logger = Logger.obtenerInstancia();

  constructor(config, { esProduccion }) {
    this.#config = config;
    this.#esProduccion = esProduccion;
  }

  #estaConfigurado() {
    const { serviceId, templateId, publicKey, privateKey } = this.#config;
    return Boolean(serviceId && templateId && publicKey && privateKey);
  }

  async enviar(parametros) {
    if (!this.#estaConfigurado()) {
      // Solo en desarrollo local, sin credenciales de EmailJS, se muestra el código en
      // la consola para poder probar. En producción esto es un error.
      if (!this.#esProduccion) {
        this.#logger.advertencia('EmailJS no está configurado: correo simulado (solo desarrollo)', {
          para: parametros.to_email,
          codigo: parametros.codigo,
          enlace: parametros.enlace,
        });
        return;
      }
      throw new ErrorServicioExterno('El envío de correos no está configurado en el servidor');
    }

    try {
      await emailjs.send(this.#config.serviceId, this.#config.templateId, parametros, {
        publicKey: this.#config.publicKey,
        privateKey: this.#config.privateKey,
      });
      this.#logger.info('Correo de verificación enviado', { para: parametros.to_email });
    } catch (error) {
      // EmailJS responde { status, text } cuando rechaza el envío (cuota, plantilla, claves).
      this.#logger.error('EmailJS no pudo enviar el correo', {
        para: parametros.to_email,
        estado: error?.status,
        respuesta: error?.text ?? error?.message,
      });
      throw new ErrorServicioExterno('No se pudo enviar el correo de verificación', 502);
    }
  }
}
