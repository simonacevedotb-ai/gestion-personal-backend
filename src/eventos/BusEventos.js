// Patrón Observer: el servicio de autenticación "publica" lo que pasa
// (cuenta registrada, verificación reenviada...) y los observadores suscritos
// reaccionan sin que el servicio sepa quiénes son. Para agregar, por ejemplo,
// un correo de bienvenida, basta con suscribir otro observador.

export const EVENTOS = Object.freeze({
  CUENTA_REGISTRADA: 'cuenta.registrada',
  VERIFICACION_REENVIADA: 'verificacion.reenviada',
  CUENTA_VERIFICADA: 'cuenta.verificada',
  SESION_INICIADA: 'sesion.iniciada',
});

export class BusEventos {
  #observadores = new Map();

  // Un observador es cualquier objeto con el método actualizar(evento, datos).
  suscribir(evento, observador) {
    if (typeof observador?.actualizar !== 'function') {
      throw new TypeError('El observador debe tener un método actualizar(evento, datos)');
    }
    const lista = this.#observadores.get(evento) ?? [];
    lista.push(observador);
    this.#observadores.set(evento, lista);
  }

  // Avisa a todos los observadores y espera a que terminen. Si uno falla, los demás
  // igual se ejecutan (Promise.allSettled) y quien publica recibe el resultado de cada uno.
  async publicar(evento, datos) {
    const lista = this.#observadores.get(evento) ?? [];
    const resultados = await Promise.allSettled(
      lista.map((observador) => observador.actualizar(evento, datos)),
    );
    return {
      exitoso: resultados.every((resultado) => resultado.status === 'fulfilled'),
      errores: resultados
        .filter((resultado) => resultado.status === 'rejected')
        .map((resultado) => resultado.reason),
    };
  }
}
