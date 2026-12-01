// Página HTML mínima para /api/auth/oauth/resultado (solo para pruebas desde el navegador).
// Todo lo que viene de la URL se escapa para evitar inyección de HTML.
const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

export function paginaResultadoOAuth({ codigo = null, error = null, codigoError = null }) {
  const contenido = error
    ? `<h1>No se pudo iniciar sesión</h1>
       <p class="error">${escapar(error)}</p>
       ${codigoError ? `<p>Código de error: <code>${escapar(codigoError)}</code></p>` : ''}`
    : `<h1>Inicio de sesión correcto</h1>
       <p>Código de un solo uso (vence en 5 minutos):</p>
       <pre id="codigo">${escapar(codigo)}</pre>
       <p>Cámbielo por el JWT con:</p>
       <pre>POST /api/auth/oauth/token
Content-Type: application/json

{ "codigo": "${escapar(codigo)}" }</pre>`;

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Resultado de OAuth</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 42rem; margin: 3rem auto; padding: 0 1rem; color: #1f2933; }
    pre { background: #f1f5f9; padding: 1rem; border-radius: .5rem; white-space: pre-wrap; word-break: break-all; }
    .error { color: #b42318; font-weight: 600; }
  </style>
</head>
<body>
  ${contenido}
</body>
</html>`;
}
