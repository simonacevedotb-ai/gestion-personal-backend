// Interfaz común de los generadores de reportes. Hoy existe el PDF; un generador de
// Excel o CSV solo tendría que implementar estos tres miembros y registrarse en la fábrica.
export class GeneradorReporte {
  constructor() {
    if (new.target === GeneradorReporte) {
      throw new Error('GeneradorReporte es abstracto: use un generador concreto');
    }
  }

  get tipoContenido() {
    throw new Error('Cada generador debe definir tipoContenido');
  }

  get extension() {
    throw new Error('Cada generador debe definir extension');
  }

  // Recibe { titulo, personas, correoSolicitante, fechaGeneracion, zonaHoraria }
  // y devuelve una Promise<Buffer> con el archivo completo.
  async generar(_datos) {
    throw new Error('Cada generador debe implementar generar()');
  }
}
