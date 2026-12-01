// Observador que deja constancia en el log de cada evento de autenticación.
// Nunca registra contraseñas, códigos ni tokens: solo el id y el correo de la cuenta.
import { Logger } from '../../utilidades/logger.js';

export class AuditorEventos {
  #logger = Logger.obtenerInstancia();

  async actualizar(evento, { cuenta, metodo }) {
    this.#logger.info(`Evento ${evento}`, {
      cuentaId: cuenta?.id,
      correo: cuenta?.correo,
      metodo,
    });
  }
}
