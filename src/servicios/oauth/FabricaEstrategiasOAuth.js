// Patrón Factory Method: crear() decide qué estrategia construir a partir del nombre
// que llega en la ruta y le entrega su configuración y su URL de retorno.
// Agregar otro proveedor es registrar un creador más, sin tocar ServicioOAuth.
import { ErrorNoEncontrado, ErrorServicioExterno } from '../../errores/errores.js';
import { EstrategiaFacebook } from './EstrategiaFacebook.js';
import { EstrategiaGoogle } from './EstrategiaGoogle.js';

export class FabricaEstrategiasOAuth {
  #creadores;

  constructor({ urlPublica, google, facebook }) {
    const urlRetorno = (proveedor) => `${urlPublica}/api/auth/${proveedor}/callback`;
    this.#creadores = new Map([
      ['google', () => new EstrategiaGoogle({ ...google, urlRetorno: urlRetorno('google') })],
      ['facebook', () => new EstrategiaFacebook({ ...facebook, urlRetorno: urlRetorno('facebook') })],
    ]);
  }

  get proveedores() {
    return [...this.#creadores.keys()];
  }

  crear(proveedor) {
    const creador = this.#creadores.get(proveedor);
    if (!creador) throw new ErrorNoEncontrado(`El proveedor "${proveedor}" no está soportado`);

    const estrategia = creador();
    if (!estrategia.estaConfigurada()) {
      throw new ErrorServicioExterno(
        `El ingreso con ${estrategia.nombreVisible} no está configurado en el servidor`,
      );
    }
    return estrategia;
  }
}
