// Patrón Repository para authentication.verificacion_correo.
// Solo se guardan hashes del código y del enlace, nunca los valores reales.
// Las operaciones de "usar" son un UPDATE ... WHERE usado_en IS NULL ... RETURNING:
// si dos peticiones llegan a la vez, solo una puede consumir el código.

function aVerificacion(fila) {
  return {
    id: fila.id,
    cuentaId: fila.cuenta_id,
    codigoHash: fila.codigo_hash,
    codigoSal: fila.codigo_sal,
    intentos: fila.intentos,
    expiraEn: fila.expira_en,
    usadoEn: fila.usado_en,
    anuladoEn: fila.anulado_en,
  };
}

export class RepositorioVerificaciones {
  #sql;

  constructor(sql) {
    this.#sql = sql;
  }

  // Al reenviar, la verificación anterior queda anulada y se crea una nueva.
  async reemplazarPendiente({ cuentaId, codigoHash, codigoSal, tokenHash, expiraEn }) {
    await this.#sql.begin(async (tx) => {
      await this.anularPendientes(cuentaId, tx);
      await tx`
        INSERT INTO authentication.verificacion_correo
          (cuenta_id, codigo_hash, codigo_sal, token_hash, expira_en)
        VALUES (${cuentaId}, ${codigoHash}, ${codigoSal}, ${tokenHash}, ${expiraEn})`;
    });
  }

  async anularPendientes(cuentaId, db = this.#sql) {
    await db`
      UPDATE authentication.verificacion_correo
      SET anulado_en = NOW()
      WHERE cuenta_id = ${cuentaId} AND usado_en IS NULL AND anulado_en IS NULL`;
  }

  async buscarVigente(cuentaId) {
    const [fila] = await this.#sql`
      SELECT id, cuenta_id, codigo_hash, codigo_sal, intentos, expira_en, usado_en, anulado_en
      FROM authentication.verificacion_correo
      WHERE cuenta_id = ${cuentaId} AND usado_en IS NULL AND anulado_en IS NULL
      ORDER BY creado_en DESC
      LIMIT 1`;
    return fila ? aVerificacion(fila) : null;
  }

  async buscarPorTokenHash(tokenHash) {
    const [fila] = await this.#sql`
      SELECT id, cuenta_id, codigo_hash, codigo_sal, intentos, expira_en, usado_en, anulado_en
      FROM authentication.verificacion_correo
      WHERE token_hash = ${tokenHash}`;
    return fila ? aVerificacion(fila) : null;
  }

  // Suma un intento solo si quedan intentos; devuelve el total o null si ya se agotaron.
  async registrarIntento(id, maximoIntentos) {
    const [fila] = await this.#sql`
      UPDATE authentication.verificacion_correo
      SET intentos = intentos + 1
      WHERE id = ${id}
        AND intentos < ${maximoIntentos}
        AND usado_en IS NULL
        AND anulado_en IS NULL
      RETURNING intentos`;
    return fila ? fila.intentos : null;
  }

  // Marca el código como usado y la cuenta como verificada en una sola transacción.
  async consumirYVerificarCuenta(id, cuentaId) {
    return this.#sql.begin(async (tx) => {
      const [usada] = await tx`
        UPDATE authentication.verificacion_correo
        SET usado_en = NOW()
        WHERE id = ${id}
          AND usado_en IS NULL
          AND anulado_en IS NULL
          AND expira_en > NOW()
        RETURNING id`;
      if (!usada) return false;
      await tx`
        UPDATE authentication.cuenta
        SET verificado = TRUE, actualizado_en = NOW()
        WHERE id = ${cuentaId}`;
      return true;
    });
  }
}
