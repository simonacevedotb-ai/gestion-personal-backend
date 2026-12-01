# srv-gestion

Microservicio de **gestión de personal**: CRUD de personas, teléfonos, redes sociales y perfiles sociales.
Todas las rutas `/api/...` exigen un JWT válido emitido por `srv-autenticacion` (da igual si la persona entró con correo, Google o Facebook). El token se verifica aquí mismo con el `JWT_SECRET` compartido.

- Rama: `srv-gestion` · Puerto local: `3000` · Esquema de base de datos: `personal_management`
- Documentación completa del proyecto (arquitectura, despliegue, patrones): rama `main`.

## Ejecutar en local

```bash
npm install
cp .env.example .env      # y complete los valores
npm run dev               # o npm start
```

Requiere Node.js 20.12 o superior. Antes de arrancar, ejecute `parametrization/02_personal_management.sql` (rama `main`) en Supabase.

## Endpoints (todos con `Authorization: Bearer <token>`)

| Recurso | Método y ruta | Cuerpo | Respuesta |
|---|---|---|---|
| Personas | `GET /api/usuarios` | — | Personas activas con su edad |
| | `GET /api/usuarios/detalle` | — | Personas activas con teléfonos y perfiles (lo usa `srv-reportes`) |
| | `GET /api/usuarios/:id` | — | Persona con teléfonos y perfiles · `404` |
| | `POST /api/usuarios` | `nombreCompleto`, `fechaNacimiento` (AAAA-MM-DD), `ciudad` | `201` · `400` |
| | `PUT /api/usuarios/:id` | igual que POST | `200` · `400` · `404` |
| | `DELETE /api/usuarios/:id` | — | `200` borrado lógico (`estado = 0`) · `404` |
| Teléfonos | `GET /api/telefonos` | — | Teléfonos de personas activas |
| | `GET /api/telefonos/usuario/:usuarioId` | — | Teléfonos de una persona · `404` |
| | `POST /api/telefonos` | `numero`, `tipo`, `usuarioId`, `activo` (opcional) | `201` · `400` |
| | `PUT /api/telefonos/:id` | igual que POST | `200` · `400` · `404` |
| | `DELETE /api/telefonos/:id` | — | `200` · `404` |
| Redes sociales | `GET /api/redes-sociales` | — | Catálogo de redes |
| | `POST /api/redes-sociales` | `nombre` | `201` · `409` si ya existe |
| | `PUT /api/redes-sociales/:id` | `nombre` | `200` · `404` · `409` |
| | `DELETE /api/redes-sociales/:id` | — | `200` · `404` · `409` si tiene perfiles |
| Perfiles sociales | `GET /api/perfiles-sociales` | — | Perfiles de personas activas |
| | `GET /api/perfiles-sociales/usuario/:usuarioId` | — | Perfiles de una persona · `404` |
| | `POST /api/perfiles-sociales` | `redSocialId`, `usuarioId`, `urlPerfil` | `201` · `400` · `409` si ya tiene perfil en esa red |
| | `PUT /api/perfiles-sociales/:redSocialId/:usuarioId` | `urlPerfil` | `200` · `404` |
| | `DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` | — | `200` · `404` |

- La **edad** se calcula en el servidor; `edad` y `estado` enviados por el cliente se ignoran.
- Tipos de teléfono: `Celular`, `Fijo`, `Trabajo`, `Otro`. Número: 7 a 15 dígitos, admite `+` inicial.
- Errores: siempre `{ "error": "mensaje", "detalles": [{ "campo": "...", "mensaje": "..." }] }`.

## Estructura

```
src/
├── server.js / app.js / contenedor.js
├── config/                variables de entorno y pool de PostgreSQL (Singleton)
├── rutas/                 endpoints
├── middleware/            JWT, validación de ids de ruta, 404 y manejador central de errores
├── controladores/         HTTP ↔ servicios
├── servicios/             reglas de negocio
├── modelos/entidades/     Persona, Telefono, RedSocial, PerfilSocial (campos privados #)
├── modelos/repositorios/  todo el SQL (Repository)
└── validacion/            reglas encadenadas (Chain of Responsibility)
```
