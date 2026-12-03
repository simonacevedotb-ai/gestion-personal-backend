# Backend de gestión de personal — microservicios con Node.js

Backend para una aplicación móvil (React Native) que administra el personal de una organización: personas, teléfonos y perfiles en redes sociales. Cada usuario inicia sesión con **correo verificado**, **Google** o **Facebook** (OAuth 2.0) y puede descargar un **reporte PDF** con todo el personal.

El backend se divide en **tres microservicios API REST** independientes. Cada uno está en su propia rama, tiene su propio `package.json` y se despliega por separado en **Render**. Los datos están en **PostgreSQL (Supabase)**.

**Aprendiz:** Simón Acevedo Taborda · **Ficha:** 3406211 · SENA — Tecnólogo en Análisis y Desarrollo de Software

---

## Contenido

1. [Arquitectura](#1-arquitectura)
2. [Ramas y servicios desplegados](#2-ramas-y-servicios-desplegados)
3. [Instalación local](#3-instalación-local)
4. [Base de datos en Supabase](#4-base-de-datos-en-supabase)
5. [Variables de entorno](#5-variables-de-entorno)
6. [Configuración de Google, Facebook y EmailJS](#6-configuración-de-google-facebook-y-emailjs)
7. [Despliegue en Render](#7-despliegue-en-render)
8. [Endpoints](#8-endpoints)
9. [Integración con React Native](#9-integración-con-react-native)
10. [Patrones de diseño](#10-patrones-de-diseño)
11. [Validación, encapsulamiento y manejo de errores](#11-validación-encapsulamiento-y-manejo-de-errores)
12. [Reporte PDF](#12-reporte-pdf)
13. [Colección de Postman](#13-colección-de-postman)
14. [Evidencias](#14-evidencias)

---

## 1. Arquitectura

```mermaid
flowchart LR
    App["App React Native"]

    subgraph Render
        Auth["srv-autenticacion<br/>:3001"]
        Ges["srv-gestion<br/>:3000"]
        Rep["srv-reportes<br/>:3002"]
    end

    subgraph Supabase["Supabase · PostgreSQL"]
        EA[("esquema<br/>authentication")]
        EP[("esquema<br/>personal_management")]
    end

    Google["Google OAuth 2.0"]
    Facebook["Facebook Login"]
    EmailJS["EmailJS"]

    App -- "registro, login, OAuth → JWT" --> Auth
    App -- "Bearer JWT" --> Ges
    App -- "Bearer JWT → PDF" --> Rep
    Auth --> EA
    Ges --> EP
    Rep -- "HTTPS + mismo JWT<br/>GET /api/usuarios/detalle" --> Ges
    Auth <--> Google
    Auth <--> Facebook
    Auth -- "correo de verificación" --> EmailJS
```

| Microservicio | Rama | Puerto local | Datos | Responsabilidad |
|---|---|---|---|---|
| Autenticación | `srv-autenticacion` | 3001 | Esquema `authentication` | Registro, verificación del correo, login (correo, Google, Facebook) y emisión del JWT |
| Gestión de personal | `srv-gestion` | 3000 | Esquema `personal_management` | CRUD de personas, teléfonos, redes sociales y perfiles sociales |
| Reportes | `srv-reportes` | 3002 | Sin base de datos | PDF con los datos que entrega `srv-gestion` por HTTPS |

- Los tres servicios comparten **`JWT_SECRET`**: autenticación **firma** el token y los otros dos lo **verifican por sí mismos** (no le preguntan a autenticación). Sin token válido, responden `401`.
- **Ningún servicio consulta las tablas de otro.** Reportes obtiene los datos de gestión por HTTPS, reenviando el token del usuario.
- Cada servicio está organizado por capas: **rutas → middleware → controladores → servicios → modelos** (entidades y repositorios).

## 2. Ramas y servicios desplegados

| Rama | Contenido | Plataforma | Dirección pública |
|---|---|---|---|
| `main` | README, scripts SQL, colección de Postman, evidencias | No se despliega | — |
| `srv-autenticacion` | Solo el microservicio de autenticación | Render | https://srv-autenticacion-1e5m.onrender.com |
| `srv-gestion` | Solo el microservicio de gestión de personal | Render | https://srv-gestion-svkx.onrender.com |
| `srv-reportes` | Solo el microservicio de reportes | Render | https://srv-reportes-12pj.onrender.com |

Las ramas de servicio tienen en la raíz `package.json`, `.env.example`, `.gitignore`, `README.md` y `src/`. **No se fusionan entre sí ni con `main`.**

Estructura de `main`:

```
main
├── README.md
├── parametrization/
│   ├── 01_authentication.sql         esquema authentication + datos ficticios
│   └── 02_personal_management.sql    esquema personal_management + datos ficticios
├── postman/
│   ├── gestion-personal.postman_collection.json
│   ├── local.postman_environment.json
│   └── produccion.postman_environment.json
└── docs/
    ├── evidencias/                   capturas de pantalla
    └── reporte_ejemplo.pdf           PDF generado por el sistema desplegado
```

## 3. Instalación local

Requisitos: **Node.js 20.12 o superior** (se usa `process.loadEnvFile` para leer el `.env`, sin `dotenv`) y un proyecto de Supabase (ver sección 4).

Cada servicio se clona desde su rama en una carpeta aparte:

```bash
git clone -b srv-autenticacion --single-branch <url-del-repositorio> srv-autenticacion
git clone -b srv-gestion       --single-branch <url-del-repositorio> srv-gestion
git clone -b srv-reportes      --single-branch <url-del-repositorio> srv-reportes
```

En cada carpeta:

```bash
npm install
cp .env.example .env    # completar los valores (sección 5)
npm run dev             # o npm start
```

Orden recomendado: `srv-autenticacion` (3001), `srv-gestion` (3000) y `srv-reportes` (3002). `GET /` en cada uno responde `{ "estado": "activo" }`.

> Sin credenciales de EmailJS y con `NODE_ENV` distinto de `production`, el correo de verificación se simula y el código aparece en la consola del servicio. Esto sirve solo para desarrollo; en producción EmailJS es obligatorio.

## 4. Base de datos en Supabase

1. Crear un proyecto en [supabase.com](https://supabase.com) (plan gratuito).
2. En **SQL Editor → New query**, ejecutar `parametrization/01_authentication.sql` y luego `parametrization/02_personal_management.sql`. Se crean los dos esquemas con datos **ficticios**. No se usan tablas en `public`, porque Supabase puede exponerlas por su Data API.
3. En **Connect → Session pooler**, copiar la cadena de conexión. El usuario tiene la forma `postgres.[ref-del-proyecto]`. Se usa el *pooler* porque la conexión directa del plan gratuito solo funciona por IPv6. Si la contraseña tiene caracteres especiales (`@`, `#`, `/`…), hay que codificarlos en la URL.
4. Esa cadena va en `DATABASE_URL` de `srv-autenticacion` y de `srv-gestion`. Cada servicio solo usa **su** esquema.

| Plataforma | Modo del pooler | Puerto | `DB_PREPARE` |
|---|---|---|---|
| Render | Session | 5432 | `true` |
| Vercel | Transaction | 6543 | `false` |

La conexión siempre es cifrada (`DB_SSL=true`). Supabase Auth **no** se usa: la autenticación la implementa `srv-autenticacion`.

## 5. Variables de entorno

Cada rama trae un `.env.example` sin secretos. El `.env` real está en `.gitignore` y **nunca** se sube. En Render, las variables se ponen en el panel del servicio.

### srv-autenticacion

| Variable | Ejemplo | Descripción |
|---|---|---|
| `PORT` | `3001` | Puerto (Render lo asigna solo) |
| `NODE_ENV` | `production` | En producción el correo no se simula |
| `PUBLIC_URL` | `https://srv-autenticacion-1e5m.onrender.com` | Dirección pública del servicio. Con ella se arman las URL de retorno de OAuth y el enlace del correo. En Render se toma sola de `RENDER_EXTERNAL_URL` si se deja vacía |
| `CORS_ORIGINS` | `*` | Orígenes permitidos, separados por coma |
| `DATABASE_URL` | `postgresql://postgres.ref:clave@...pooler.supabase.com:5432/postgres` | Session pooler de Supabase |
| `DB_SSL` / `DB_PREPARE` | `true` / `true` | Ver sección 4 |
| `JWT_SECRET` | _(cadena aleatoria larga)_ | **Igual en los tres servicios** |
| `JWT_EXPIRES_IN` | `2h` | Duración del token |
| `APP_REDIRECT_URL` | `https://srv-autenticacion-1e5m.onrender.com/api/auth/oauth/resultado` | A dónde vuelve OAuth con `?codigo=`. Para la revisión en clase: el enlace profundo de la app (por ejemplo `miapp://auth`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | | Credenciales OAuth de Google |
| `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET` | | Credenciales de la app de Meta |
| `FACEBOOK_GRAPH_VERSION` | `v23.0` | Versión de la Graph API |
| `EMAILJS_SERVICE_ID` / `EMAILJS_TEMPLATE_ID` | | Servicio y plantilla de EmailJS |
| `EMAILJS_PUBLIC_KEY` / `EMAILJS_PRIVATE_KEY` | | Claves de la cuenta de EmailJS |

### srv-gestion

| Variable | Ejemplo | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto |
| `NODE_ENV` | `production` | |
| `CORS_ORIGINS` | `*` | |
| `ZONA_HORARIA` | `America/Bogota` | Para calcular la edad y validar fechas futuras |
| `DATABASE_URL`, `DB_SSL`, `DB_PREPARE` | | Igual que en autenticación |
| `JWT_SECRET` | _(el mismo)_ | Para verificar el token |

### srv-reportes

| Variable | Ejemplo | Descripción |
|---|---|---|
| `PORT` | `3002` | Puerto |
| `NODE_ENV` | `production` | |
| `CORS_ORIGINS` | `*` | |
| `ZONA_HORARIA` | `America/Bogota` | Fecha y hora del reporte |
| `JWT_SECRET` | _(el mismo)_ | Para verificar el token |
| `GESTION_URL` | `https://srv-gestion-svkx.onrender.com` | Dirección pública de `srv-gestion` |
| `GESTION_TIMEOUT_MS` | `75000` | Tiempo máximo de espera (Render gratuito tarda ~1 min en despertar) |
| `GESTION_REINTENTOS` | `1` | Reintentos si gestión no responde o responde 5xx |

## 6. Configuración de Google, Facebook y EmailJS

### Google (Google Cloud Console)

1. Crear un proyecto en [console.cloud.google.com](https://console.cloud.google.com).
2. **APIs y servicios → Pantalla de consentimiento de OAuth**: tipo *Externo*, nombre de la app y correo de soporte. Mientras esté en modo *Prueba*, agregar en **Usuarios de prueba** las cuentas que van a iniciar sesión.
3. **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web**.
4. En **URI de redireccionamiento autorizados**:
   - `https://srv-autenticacion-1e5m.onrender.com/api/auth/google/callback`
   - `http://localhost:3001/api/auth/google/callback` (para pruebas locales)
5. Copiar el **ID de cliente** y el **secreto** en `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.

Scopes que se piden: `openid email profile`.

### Facebook (Meta for Developers)

1. En [developers.facebook.com](https://developers.facebook.com), **Crear app** con el caso de uso *Autenticar y solicitar datos a usuarios con el inicio de sesión con Facebook*.
2. En los permisos del caso de uso, agregar **`email`** (`public_profile` viene por defecto).
3. **Inicio de sesión con Facebook → Configuración → URI de redireccionamiento de OAuth válidos**: `https://srv-autenticacion-1e5m.onrender.com/api/auth/facebook/callback`
4. **Configuración de la app → Básica**: copiar el **Identificador de la app** y la **Clave secreta** en `FACEBOOK_APP_ID` y `FACEBOOK_APP_SECRET`.
5. En modo **desarrollo** solo pueden entrar las cuentas con un rol en la app (**Roles de la app → Evaluadores**). Para la revisión, agregar la cuenta que se va a usar en clase.

Scopes que se piden: `email,public_profile`. Si la cuenta de Facebook no entrega correo (por ejemplo, porque se creó con un teléfono o porque la persona no dio el permiso), el servicio responde con el error `correo_no_disponible`.

### EmailJS

1. Crear una cuenta en [emailjs.com](https://www.emailjs.com).
2. **Email Services → Add New Service** (por ejemplo, Gmail). Copiar el **Service ID**.
3. **Email Templates → Create New Template**:
   - **To Email:** `{{to_email}}`
   - **Subject:** `{{asunto}}`
   - **Content:**
     ```
     Hola {{to_name}}:

     Tu código de verificación es: {{codigo}}
     Vence en {{minutos}} minutos y solo se puede usar una vez.

     También puedes verificar tu correo con este enlace:
     {{enlace}}

     Si no creaste una cuenta, ignora este mensaje.
     ```
   Copiar el **Template ID**.
4. **Account → General**: copiar la **Public Key** y la **Private Key**. **Account → Security → API Settings**: elegir **Server-side** y guardar con **Save Changes**. Con el modo por defecto (*Client-side*), EmailJS rechaza los envíos desde el servidor con un error 403.

Variables que envía el backend a la plantilla: `to_email`, `to_name`, `asunto`, `codigo`, `enlace`, `minutos`.
Plan gratuito: 200 envíos al mes y 1 petición por segundo. El envío se hace por HTTPS desde el backend con `@emailjs/nodejs`, así que no le afecta el bloqueo de SMTP de Render.

## 7. Despliegue en Render

Se crea un **Web Service por microservicio**, cada uno conectado a **su rama**:

1. **New → Web Service** → conectar el repositorio de GitHub.
2. **Branch:** `srv-autenticacion` (luego `srv-gestion` y `srv-reportes`).
3. **Runtime:** Node · **Region:** Ohio (la misma región que el proyecto de Supabase) · **Build Command:** `npm install` · **Start Command:** `npm start` · **Instance type:** Free.
4. **Environment → Add from .env:** pegar las variables de la sección 5 **de ese servicio**, con `NODE_ENV=production`. Conviene revisar después la lista, porque si se pegan las de otro servicio, el despliegue funciona pero Google y Facebook responden 503 ("no está configurado").
5. **Deploy.** Al terminar, abrir la dirección `https://...onrender.com/`, que debe responder `"estado": "activo"`.

Render puede pedir una tarjeta aunque el plan sea **Free**: hace una retención temporal de 1 USD para verificar la cuenta y no la cobra.

Orden usado:

1. Desplegar `srv-gestion` y copiar su dirección.
2. Desplegar `srv-autenticacion`. `PUBLIC_URL` y `APP_REDIRECT_URL` pueden quedar vacías, porque se toman de `RENDER_EXTERNAL_URL`. Registrar sus URL de retorno en Google y Facebook.
3. Desplegar `srv-reportes` con `GESTION_URL` apuntando a gestión.

- El puerto se toma de `PORT` (Render lo asigna).
- Cada `git push` a una rama de servicio vuelve a desplegar ese servicio (*Auto-Deploy*).
- `GET /salud` en autenticación y en gestión comprueba la conexión con Supabase. En reportes comprueba que gestión responda.
- Render gratuito suspende el servicio tras 15 minutos sin tráfico y tarda cerca de un minuto en despertar. Por eso reportes espera hasta 75 s y reintenta una vez. Antes de una demostración conviene abrir `/` de los tres servicios.
- El `state` de OAuth, los códigos de un solo uso y los intentos de verificación se guardan en la base de datos, no en memoria, así que sobreviven a reinicios.
- Facebook a veces llama **varias veces seguidas** al callback con la misma dirección. Solo la primera puede usar el `state`, así que `ControladorOAuth` guarda por 2 minutos la respuesta de cada petición: una repetición idéntica recibe la misma redirección en vez de un error `estado_invalido`.

## 8. Endpoints

Todas las respuestas son JSON, excepto el PDF y las redirecciones de OAuth. Los errores tienen siempre el mismo formato en los tres servicios:

```json
{ "error": "Datos inválidos", "detalles": [{ "campo": "correo", "mensaje": "El campo correo no tiene un formato de correo válido" }] }
```

### srv-autenticacion (`/api/auth`)

| Método y ruta | Entrada | Respuesta |
|---|---|---|
| `POST /api/auth/registro` | `{ correo, password, nombre }` | `201` cuenta creada y código enviado · `409` correo ya registrado · `400` datos inválidos |
| `POST /api/auth/verificar` | `{ correo, codigo }` | `200` · `400` código inválido, usado, vencido o sin intentos |
| `GET /api/auth/verificar?token=` | `token` del enlace del correo | `200` · `400` inválido, usado o vencido |
| `POST /api/auth/reenviar-verificacion` | `{ correo }` | `200` (anula el código anterior) |
| `POST /api/auth/login` | `{ correo, password }` | `200 { token, tipo, expiraEn, cuenta }` · `401` mismo mensaje si el correo no existe o la clave es errada · `403` clave correcta pero cuenta sin verificar |
| `GET /api/auth/google` | — | `302` a Google |
| `GET /api/auth/google/callback` | `code`, `state` (los envía Google) | `302` a `APP_REDIRECT_URL?codigo=...` o `?error=...&mensaje=...` |
| `GET /api/auth/facebook` | — | `302` a Facebook |
| `GET /api/auth/facebook/callback` | `code`, `state` (los envía Facebook) | `302` a `APP_REDIRECT_URL?codigo=...` o `?error=...` |
| `POST /api/auth/oauth/token` | `{ codigo }` | `200 { token, ... }` · `401` código inválido, usado o vencido |
| `GET /api/auth/oauth/resultado?codigo=` | `codigo` | `200` muestra el código (para probar sin la app) |
| `GET /api/auth/perfil` | `Authorization: Bearer <token>` | `200` datos de la cuenta y métodos de ingreso, sin datos sensibles · `401` |

Reglas de la verificación del correo: código de 6 dígitos y enlace aleatorios, guardados como **hash**. Vencen a los **15 minutos**, son de **un solo uso** y el código admite **5 intentos**. Reenviar anula la verificación anterior. Si EmailJS falla, la cuenta igual queda creada (`correoEnviado: false`) y la persona puede pedir el reenvío.

El JWT es igual para los tres métodos de ingreso: firma `HS256`, `sub` (id de la cuenta), `correo`, `iat` y `exp`.

### srv-gestion (todas con `Authorization: Bearer <token>`)

| Recurso | Método y ruta | Cuerpo | Respuesta |
|---|---|---|---|
| Personas | `GET /api/usuarios` | — | Personas activas con su `edad` |
| | `GET /api/usuarios/detalle` | — | Personas activas con `telefonos` y `perfilesSociales` (lo usa reportes) |
| | `GET /api/usuarios/:id` | — | Persona con teléfonos y perfiles · `404` |
| | `POST /api/usuarios` | `{ nombreCompleto, fechaNacimiento: "AAAA-MM-DD", ciudad }` | `201` · `400` |
| | `PUT /api/usuarios/:id` | igual que POST | `200` · `400` · `404` |
| | `DELETE /api/usuarios/:id` | — | `200` borrado lógico (`estado = 0`) · `404` |
| Teléfonos | `GET /api/telefonos` | — | Teléfonos de personas activas |
| | `GET /api/telefonos/usuario/:usuarioId` | — | Teléfonos de una persona · `404` |
| | `POST /api/telefonos` | `{ numero, tipo, usuarioId, activo? }` | `201` · `400` (también si la persona no existe) |
| | `PUT /api/telefonos/:id` | igual que POST | `200` · `400` · `404` |
| | `DELETE /api/telefonos/:id` | — | `200` · `404` |
| Redes sociales | `GET /api/redes-sociales` | — | Catálogo |
| | `POST /api/redes-sociales` | `{ nombre }` | `201` · `409` nombre repetido |
| | `PUT /api/redes-sociales/:id` | `{ nombre }` | `200` · `404` · `409` |
| | `DELETE /api/redes-sociales/:id` | — | `200` · `404` · `409` si tiene perfiles asociados |
| Perfiles sociales | `GET /api/perfiles-sociales` | — | Perfiles de personas activas |
| | `GET /api/perfiles-sociales/usuario/:usuarioId` | — | Perfiles de una persona · `404` |
| | `POST /api/perfiles-sociales` | `{ redSocialId, usuarioId, urlPerfil }` | `201` · `400` · `409` si ya tiene perfil en esa red |
| | `PUT /api/perfiles-sociales/:redSocialId/:usuarioId` | `{ urlPerfil }` | `200` · `404` |
| | `DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` | — | `200` · `404` |

### srv-reportes

| Método y ruta | Entrada | Respuesta |
|---|---|---|
| `GET /api/reportes/personas` | `Authorization: Bearer <token>` | `200` archivo PDF · `401` sin token válido · `502`/`503` JSON si gestión no responde |

### Códigos HTTP

| Código | Uso |
|---|---|
| `200` / `201` | Operación correcta / registro creado |
| `400` | Datos inválidos o referencia inexistente (indica el campo en `detalles`) |
| `401` | Sin sesión válida o credenciales incorrectas |
| `403` | Cuenta sin verificar |
| `404` | Registro o ruta inexistente |
| `409` | Registro duplicado o relacionado con otros datos |
| `500` | Error interno no previsto (sin detalles internos) |
| `502` / `503` | Un servicio del que se depende no responde (gestión, Google, Facebook, EmailJS, base de datos) |

## 9. Integración con React Native

- La sesión viaja en el encabezado `Authorization: Bearer <token>`. No se usan cookies.
- **Correo:** `POST /api/auth/login` devuelve el `token`, que la app guarda (por ejemplo con `expo-secure-store`).
- **Google / Facebook:**
  1. La app abre `https://srv-autenticacion-1e5m.onrender.com/api/auth/google` en el navegador del sistema (con Expo: `WebBrowser.openAuthSessionAsync(url, 'miapp://auth')`).
  2. El backend hace todo el flujo OAuth y redirige a `APP_REDIRECT_URL?codigo=...`.
  3. La app lee el `codigo` y lo cambia por el JWT con `POST /api/auth/oauth/token`. **El JWT nunca viaja en la URL** y el código vence en 5 minutos.
- **Errores de OAuth:** si la persona cancela o el proveedor no entrega correo, la redirección trae `?error=acceso_cancelado` (o `correo_no_disponible`, `estado_invalido`, …) y `&mensaje=...`.
- **PDF:** se descarga con `expo-file-system` (`downloadAsync` con el encabezado `Authorization`). El nombre del archivo viene en `Content-Disposition`.
- Las direcciones, el CORS y `APP_REDIRECT_URL` se configuran con variables de entorno. Para la revisión en clase se cambia `APP_REDIRECT_URL` por el enlace profundo de la app.

## 10. Patrones de diseño

Todos están implementados en el código del proyecto (no vienen de una librería) y se usan en el flujo real de cada servicio.

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
|---|---|---|---|
| **Strategy** | `srv-autenticacion` · `src/servicios/oauth/EstrategiaOAuth.js`, `EstrategiaGoogle.js`, `EstrategiaFacebook.js` | Google y Facebook tienen URLs, parámetros y formas distintas de cambiar el código por el perfil | Cada proveedor es una estrategia con la misma interfaz (`construirUrlAutorizacion`, `obtenerPerfil`). `ServicioOAuth` funciona igual con cualquiera, y agregar otro proveedor no lo modifica |
| **Observer** | `srv-autenticacion` · `src/eventos/BusEventos.js`, `observadores/NotificadorCorreo.js`, `observadores/AuditorEventos.js` | Registrar una cuenta debe disparar el correo de verificación (y el registro en el log) sin acoplar el registro con EmailJS | El servicio publica `cuenta.registrada` o `verificacion.reenviada` y los observadores suscritos reaccionan. Si el correo falla, `Promise.allSettled` permite informarlo sin perder la cuenta creada |
| **Facade** | `srv-reportes` · `src/servicios/FachadaReportes.js` | Generar el reporte implica pedir datos a otro servicio, limpiarlos, elegir el generador, crear el PDF y armar el nombre del archivo | El controlador solo llama `generarReportePersonas()`; la fachada coordina todos los pasos por dentro |
| **Decorator** | `srv-reportes` · `src/clientes/decoradores.js` | Llamar a gestión puede fallar o tardar (Render despierta en ~1 min), y conviene medir cuánto tarda | `ClienteConReintentos` y `ClienteConMedicion` envuelven a `ClienteGestionHttp` con la misma interfaz y le agregan reintentos con espera creciente y medición de tiempos, sin modificar el cliente |
| **Factory Method** | `srv-autenticacion` · `src/servicios/oauth/FabricaEstrategiasOAuth.js` · `srv-reportes` · `src/reportes/FabricaGeneradoresReporte.js` | Crear la estrategia correcta según el proveedor de la ruta, o el generador correcto según el formato | La fábrica decide qué clase construir y con qué configuración. Quien la usa no conoce las clases concretas |
| **Adapter** | `srv-autenticacion` · `src/servicios/oauth/adaptadores.js` | Google devuelve `{ sub, email, email_verified, name }` y Facebook `{ id, email, name }` (a veces sin correo) | `AdaptadorPerfilGoogle` y `AdaptadorPerfilFacebook` exponen la misma interfaz (`idExterno`, `correo`, `nombre`, `correoVerificado`) para crear o vincular la cuenta |
| **Chain of Responsibility** | `srv-autenticacion` y `srv-gestion` · `src/validacion/reglas.js` | Cada campo necesita varias validaciones en orden (obligatorio → texto → longitud → formato) y solo debe informarse el primer error | Cada regla revisa una cosa y pasa el valor a la siguiente, o corta la cadena con el mensaje. Los setters de las entidades usan estas cadenas |
| **Repository** | `srv-autenticacion` y `srv-gestion` · `src/modelos/repositorios/` | Aislar el SQL y traducir los códigos de PostgreSQL (`23505`, `23503`) a errores del negocio | Los servicios trabajan con objetos de dominio (`Cuenta`, `Persona`…) sin escribir SQL |
| **Singleton** | Los tres · `src/utilidades/logger.js` · autenticación y gestión · `src/config/baseDatos.js` | Un pool de conexiones por petición agotaría el pooler de Supabase, y los logs deben tener un solo formato | Una única instancia, que se obtiene con `obtenerInstancia()`. El constructor rechaza `new` directo |

Los tres patrones principales para los criterios E1–E3 son **Strategy**, **Observer** y **Facade**. Los demás complementan el diseño.

## 11. Validación, encapsulamiento y manejo de errores

**Validación** (datos inválidos → `400` con el campo en `detalles`):

| Dato | Regla |
|---|---|
| Correo | Formato válido; se guarda sin espacios y en minúsculas |
| Contraseña | Mínimo 8 caracteres, con mayúscula, minúscula y número |
| Textos | Obligatorios y sin superar el tamaño de la columna (nombre 100, ciudad 60, red 45, URL 255) |
| Fecha de nacimiento | `AAAA-MM-DD`, fecha real (rechaza `2023-02-30`), no futura, desde 1900 |
| Teléfono | 7 a 15 dígitos, admite `+` inicial; tipo `Celular`, `Fijo`, `Trabajo` u `Otro` |
| Direcciones web | Empiezan por `http://` o `https://` |
| Identificadores | Enteros positivos (en el cuerpo y en la ruta) |
| Campos de control | `edad`, `estado` y `verificado` nunca se toman del cliente |

**Encapsulamiento:**

- Las entidades (`Cuenta`, `Persona`, `Telefono`, `RedSocial`, `PerfilSocial`) tienen campos privados `#` y setters que validan.
- `toJSON()` define qué sale en las respuestas: nunca contraseñas, hashes, códigos ni secretos.
- Los controladores no tienen SQL y los modelos no conocen `req` ni `res`.
- Todas las consultas son parametrizadas con las plantillas `` sql`...${valor}` `` del paquete `postgres`.

**Seguridad:**

- Contraseñas con `crypto.scrypt` y sal aleatoria.
- Códigos y tokens guardados como SHA-256 y comparados en tiempo constante.
- El `state` de OAuth es aleatorio y de un solo uso.
- El login tarda lo mismo exista o no el correo, para no revelar qué correos están registrados.

**Errores:**

- `try/catch` en todo lo que puede fallar: base de datos, EmailJS, Google, Facebook, llamadas entre servicios y generación del PDF.
- Cada servicio tiene un manejador central (`src/middleware/manejadorErrores.js`) que traduce a códigos HTTP. El cliente nunca recibe trazas ni SQL; el detalle queda en el log del servidor.
- Un error en una petición no detiene el servicio.

## 12. Reporte PDF

- **Paquete npm:** [`pdfkit`](https://www.npmjs.com/package/pdfkit), en `dependencies` del `package.json` de la rama `srv-reportes`. Instalación:

  ```bash
  npm install pdfkit
  ```

- **Datos:** `srv-reportes` pide `GET /api/usuarios/detalle` a gestión por HTTPS, reenviando el token, y recibe en una sola respuesta las personas activas con sus teléfonos y perfiles. No se conecta a la base de datos.
- **Contenido:**
  - Título, fecha y hora de generación (hora de Colombia), correo de quien lo pidió y total de personas.
  - Por cada persona: nombre completo, fecha de nacimiento, edad y ciudad, con una tabla de teléfonos (número, tipo, activo) y otra de perfiles sociales (red y dirección).
  - Si una persona no tiene teléfonos o perfiles, aparece "Sin registros".
  - Paginación "Página X de Y", tildes y eñes correctas, y textos largos que se ajustan sin cortarse.
- **Descarga:** `Content-Type: application/pdf` y `Content-Disposition: attachment; filename="reporte_personas_AAAA-MM-DD.pdf"`. El PDF se arma completo en memoria antes de enviarse (no se guarda en disco). Si gestión no responde, se devuelve `502`/`503` en JSON, **nunca un PDF incompleto**. Si no hay personas, el PDF lo indica.
- Ejemplo generado por el sistema desplegado: [`docs/reporte_ejemplo.pdf`](docs/reporte_ejemplo.pdf).

## 13. Colección de Postman

En `postman/`:

- `gestion-personal.postman_collection.json`: todas las rutas, con casos correctos y de error (400, 401, 403, 404, 409) y pruebas automáticas del código de respuesta.
- `produccion.postman_environment.json`: direcciones de los servicios desplegados.
- `local.postman_environment.json`: `localhost:3001`, `:3000` y `:3002`.

Uso:

1. Importar la colección y el entorno en Postman y elegir el entorno **Producción**.
2. En el entorno, poner `correoPrueba` y `passwordPrueba` de una cuenta ya verificada.
3. Ejecutar **Autenticación → Login**. El token queda guardado en la variable `token` y se usa en las demás peticiones.
4. Para probar el registro completo: **Registro** envía el código al correo de `correoNuevo`; ese código se pega en `codigoVerificacion` y se ejecuta **Verificar con código**.
5. Para OAuth: abrir en el navegador `.../api/auth/google`, copiar el código que muestra `/oauth/resultado`, pegarlo en `codigoOauth` y ejecutar **Canjear código OAuth**.

## 14. Evidencias

Capturas en [`docs/evidencias/`](docs/evidencias/), sin secretos visibles. Todas se tomaron contra los servicios desplegados en Render.

| Qué se evidencia | Capturas |
|---|---|
| Despliegue de cada servicio en Render mostrando su rama | [01 autenticación](docs/evidencias/01_render_srv-autenticacion.jpg) · [02 gestión](docs/evidencias/02_render_srv-gestion.jpg) · [03 reportes](docs/evidencias/03_render_srv-reportes.jpg) |
| Ingreso con Google | [04 elegir cuenta](docs/evidencias/04_google_elegir_cuenta.jpg) · [05 inicio correcto](docs/evidencias/05_google_inicio_correcto.jpg) |
| Ingreso con Facebook | [06 consentimiento](docs/evidencias/06_facebook_consentimiento.jpg) · [07 inicio correcto](docs/evidencias/07_facebook_inicio_correcto.jpg) |
| Registro y correo de verificación recibido | [08 correo](docs/evidencias/08_correo_verificacion.jpg) · [09 registro en Postman](docs/evidencias/09_postman_registro.jpg) |
| Una operación de cada recurso | [10 persona](docs/evidencias/10_postman_crear_persona.jpg) · [11 teléfono](docs/evidencias/11_postman_crear_telefono.jpg) · [12 red social](docs/evidencias/12_postman_crear_red_social.jpg) · [13 perfil social](docs/evidencias/13_postman_crear_perfil_social.jpg) |
| Errores controlados | [14 error 400](docs/evidencias/14_error_400_datos_invalidos.jpg) · [15 error 401](docs/evidencias/15_error_401_sin_token.jpg) · [16 error 403](docs/evidencias/16_error_403_correo_sin_verificar.jpg) · [17 error 409](docs/evidencias/17_error_409_registro_duplicado.jpg) |
| Reporte PDF descargado | [18 reporte en Postman](docs/evidencias/18_reporte_pdf.jpg) · [PDF de ejemplo](docs/reporte_ejemplo.pdf) |
