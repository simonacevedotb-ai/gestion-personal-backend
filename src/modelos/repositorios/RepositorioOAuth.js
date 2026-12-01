// Patrón Repository para los datos temporales de OAuth: el parámetro "state" y el
// código de un solo uso que se entrega a la app. Se guardan en la base de datos
// (no en memoria) porque Render/Vercel pueden reiniciar o tener varias instancias.

export class RepositorioOAuth {
  #sql;

  constructor(sql) {
    this.#sql = sql;
  }

  async guardarEstado({ estadoHash, proveedor, expiraEn }) {
    await this.#limpiarVencidos();
    await this.#sql`
      INSERT INTO authentication.estado_oauth (estado_hash, proveedor, expira_en)
      VALUES (${estadoHash}, ${proveedor}, ${expiraEn})`;
  }

  // Devuelve true solo la primera vez y si no venció.
  async consumirEstado(estadoHash, proveedor) {
    const [fila] = await this.#sql`
      UPDATE authentication.estado_oauth
      SET usado_en = NOW()
      WHERE estado_hash = ${estadoHash}
        AND proveedor = ${proveedor}
        AND usado_en IS NULL
        AND expira_en > NOW()
      RETURNING id`;
    return Boolean(fila);
  }

  async guardarCodigo({ codigoHash, cuentaId, expiraEn }) {
    await this.#sql`
      INSERT INTO authentication.codigo_oauth (codigo_hash, cuenta_id, expira_en)
      VALUES (${codigoHash}, ${cuentaId}, ${expiraEn})`;
  }

  // Devuelve el id de la cuenta si el código existe, no se ha usado y no venció.
  async consumirCodigo(codigoHash) {
    const [fila] = await this.#sql`
      UPDATE authentication.codigo_oauth
      SET usado_en = NOW()
      WHERE codigo_hash = ${codigoHash}
        AND usado_en IS NULL
        AND expira_en > NOW()
      RETURNING cuenta_id`;
    return fila ? fila.cuenta_id : null;
  }

  // Borra registros viejos para que las tablas no crezcan sin límite.
  async #limpiarVencidos() {
    await this.#sql`
      DELETE FROM authentication.estado_oauth WHERE expira_en < NOW() - INTERVAL '1 day'`;
    await this.#sql`
      DELETE FROM authentication.codigo_oauth WHERE expira_en < NOW() - INTERVAL '1 day'`;
  }
}
