# srv-autenticacion

Microservicio de **autenticación** del sistema de gestión de personal.
Registra cuentas con correo verificado (EmailJS), permite el ingreso con **Google** y **Facebook** (OAuth 2.0, Authorization Code) y emite el **JWT** que aceptan los otros dos servicios.

- Rama: `srv-autenticacion` · Puerto local: `3001` · Esquema de base de datos: `authentication`
- Documentación completa del proyecto (arquitectura, despliegue, patrones): rama `main`.

## Ejecutar en local

```bash
npm install
cp .env.example .env      # y complete los valores
npm run dev               # o npm start
```

Requiere Node.js 20.12 o superior (usa `process.loadEnvFile` para leer el `.env`).
Antes de arrancar, ejecute `parametrization/01_authentication.sql` (rama `main`) en Supabase.

> Sin credenciales de EmailJS y con `NODE_ENV` distinto de `production`, el correo se simula y el código aparece en la consola. En producción es obligatorio configurar EmailJS.

## Endpoints

| Método y ruta | Entrada | Respuesta |
|---|---|---|
| `GET /` | — | `200` el servicio está activo |
| `POST /api/auth/registro` | `correo`, `password`, `nombre` | `201` y envío del código · `409` correo ya registrado · `400` datos inválidos |
| `POST /api/auth/verificar` | `correo`, `codigo` | `200` · `400` inválido, usado, vencido o sin intentos |
| `GET /api/auth/verificar?token=` | `token` (enlace del correo) | `200` · `400` inválido, usado o vencido |
| `POST /api/auth/reenviar-verificacion` | `correo` | `200` (anula el código anterior) |
| `POST /api/auth/login` | `correo`, `password` | `200` con token · `401` credenciales · `403` sin verificar |
| `GET /api/auth/google` · `/google/callback` | — | Redirección a Google y regreso con `?codigo=` |
| `GET /api/auth/facebook` · `/facebook/callback` | — | Redirección a Facebook y regreso con `?codigo=` |
| `POST /api/auth/oauth/token` | `codigo` | `200` con token · `401` inválido, usado o vencido |
| `GET /api/auth/oauth/resultado?codigo=` | `codigo` | `200` muestra el código (pruebas sin la app) |
| `GET /api/auth/perfil` | `Authorization: Bearer <token>` | `200` datos de la cuenta, sin datos sensibles |

Errores: siempre `{ "error": "mensaje", "detalles": [] }`.

## Estructura

```
src/
├── server.js              arranque, apagado ordenado
├── app.js                 Express, CORS, rutas y manejador de errores
├── contenedor.js          crea y conecta todas las piezas
├── config/                variables de entorno y pool de PostgreSQL (Singleton)
├── rutas/                 definición de endpoints
├── middleware/            JWT, 404 y manejador central de errores
├── controladores/         HTTP ↔ servicios
├── servicios/             lógica: registro, verificación, sesión, OAuth (Strategy, Factory Method, Adapter)
├── eventos/               bus de eventos y observadores (Observer)
├── modelos/entidades/     clase Cuenta con campos privados
├── modelos/repositorios/  todo el SQL (Repository)
├── validacion/            reglas encadenadas (Chain of Responsibility)
└── vistas/                página HTML de /oauth/resultado
```
