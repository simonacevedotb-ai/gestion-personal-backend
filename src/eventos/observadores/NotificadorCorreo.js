// Observador que envía el correo de verificación cuando se registra una cuenta
// o cuando se pide un reenvío.
import { EVENTOS } from '../BusEventos.js';

export class NotificadorCorreo {
  #clienteCorreo;

  constructor(clienteCorreo) {
    this.#clienteCorreo = clienteCorreo;
  }

  async actualizar(evento, { cuenta, verificacion }) {
    const esReenvio = evento === EVENTOS.VERIFICACION_REENVIADA;
    // Estos nombres son las variables {{...}} de la plantilla de EmailJS.
    await this.#clienteCorreo.enviar({
      to_email: cuenta.correo,
      to_name: cuenta.nombre,
      asunto: esReenvio ? 'Tu nuevo código de verificación' : 'Verifica tu correo',
      codigo: verificacion.codigo,
      enlace: verificacion.enlace,
      minutos: String(verificacion.minutosVigencia),
    });
  }
}
