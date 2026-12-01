// Emite y verifica el JWT. Los tres métodos de ingreso (correo, Google y Facebook)
// terminan aquí, así que todos entregan exactamente el mismo tipo de token:
// sub = id de la cuenta, correo, iat y exp. Firma HS256 con JWT_SECRET.
import jwt from 'jsonwebtoken';

export class ServicioSesion {
  #secreto;
  #expiraEn;

  constructor({ secreto, expiraEn }) {
    this.#secreto = secreto;
    this.#expiraEn = expiraEn;
  }

  emitir(cuenta) {
    const token = jwt.sign({ correo: cuenta.correo }, this.#secreto, {
      algorithm: 'HS256',
      subject: String(cuenta.id),
      expiresIn: this.#expiraEn,
    });
    const { exp } = jwt.decode(token);
    return {
      token,
      tipo: 'Bearer',
      expiraEn: new Date(exp * 1000).toISOString(),
      cuenta: cuenta.toJSON(),
    };
  }

  // Lanza un error de jsonwebtoken si el token es falso, está mal formado o expiró.
  verificar(token) {
    const datos = jwt.verify(token, this.#secreto, { algorithms: ['HS256'] });
    return { id: Number(datos.sub), correo: datos.correo };
  }
}
