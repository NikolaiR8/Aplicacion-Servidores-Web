# CourseHub · Plataforma Académica (API NestJS + Cliente Web React)

Solución full-stack para la gestión académica de cursos, estudiantes y matrículas (**Proyecto Integrador · Etapa 4: Integración web final y despliegue**).

- **Backend (`src/`)**: API RESTful versionada (`/v1`) construida con **NestJS 12**, **TypeORM**, **PostgreSQL**, autenticación **JWT**, autorización por roles (`admin`, `teacher`, `student`), documentación **Swagger/OpenAPI** y notificaciones en tiempo real con **Socket.IO**.
- **Cliente Web (`client/`)**: Aplicación SPA en **React + Vite + TypeScript** con **React Router**, **Fetch API** mediante cliente HTTP centralizado (`client/src/api/httpClient.ts`) y **Context API** para sesión y rol (`client/src/context/AuthContext.tsx`).
- **Infraestructura**: Contenedores Docker multi-etapa para API y cliente web, orquestación con `compose.yaml` y validación continua en GitHub Actions (`.github/workflows/quality.yml`).

---

## 🧭 Arquitectura del Sistema

```mermaid
flowchart LR
  User["Navegador Web"] --> Client["Cliente Web (React + Vite + TS)<br/>Puerto 5173"]
  Client -->|"Fetch API + Bearer JWT<br/>CORS por entorno"| API["API NestJS v1<br/>Puerto 3000 / 3001"]
  API -->|"Swagger /api/docs"| User
  API -->|"TypeORM + Migraciones"| DB[("PostgreSQL 16<br/>Puerto 5432")]
```

### Capas y componentes principales
- **Frontend (`client/src/`)**:
  - `api/httpClient.ts`: wrapper centralizado sobre `fetch` que inyecta `Authorization: Bearer <token>`, construye query strings y transforma respuestas de error en `ApiError` (`400`, `401`, `403`, `404`, `409`, `429`).
  - `api/courseHubApi.ts`: funciones tipadas por módulo (`authApi`, `coursesApi`, `studentsApi`, `enrollmentsApi`, `usersApi`, `systemApi`).
  - `context/AuthContext.tsx`: gestiona sesión persistente en `localStorage`, verifica el token al recargar mediante `GET /v1/auth/me` y expone `role` y `hasRole(...)`.
  - `pages/`: Login (`/login`), Registro (`/register`), Catálogo de Cursos (`/courses`), Detalle/Edición (`/courses/:id`), Estudiantes (`/students`), Matrículas (`/enrollments`), Mi Sesión (`/profile`) y Diagnóstico de Errores HTTP (`/diagnostics`).
- **Backend (`src/`)**:
  - Seguridad y contrato: `ValidationPipe`, `HttpErrorFilter`, `TimingInterceptor`, `RequestLoggerMiddleware`, `ThrottlerGuard`, `AuthGuard` (JWT) y `RolesGuard`.
  - Caso de uso desacoplado: `UpdateCourseUseCase` + puerto `COURSE_REPOSITORY` + adaptador `TypeOrmCourseRepository`.
  - Base de datos: entidades TypeORM, migración inicial en `src/database/migrations/1700000000000-InitialSchema.ts` y semilla opcional idempotente `DemoSeedService`.

---

## 🌐 URLs Locales y de Producción

| Servicio | Desarrollo Local | Docker Compose (Local) | Producción (Ejemplo Render / Vercel) |
|---|---|---|---|
| **Cliente Web (React)** | `http://localhost:5173` | `http://localhost:5173` | `https://<tu-cliente>.onrender.com` o `https://<tu-app>.vercel.app` |
| **API NestJS (`/v1`)** | `http://localhost:3000/v1` | `http://localhost:3001/v1` | `https://<tu-api>.onrender.com/v1` |
| **Swagger / OpenAPI** | `http://localhost:3000/api/docs` | `http://localhost:3001/api/docs` | `https://<tu-api>.onrender.com/api/docs` |
| **Contrato OpenAPI JSON** | `http://localhost:3000/api/docs-json` | `http://localhost:3001/api/docs-json` | `https://<tu-api>.onrender.com/api/docs-json` |

> [!IMPORTANT]
> **Alineación CORS**: La variable `CORS_ORIGINS` de la API debe contener exactamente el origen (esquema + dominio + puerto, sin `/` final) desde el cual se ejecuta el cliente web. Ejemplo local: `CORS_ORIGINS=http://localhost:5173,http://localhost:3001`. En producción: `CORS_ORIGINS=https://<tu-cliente-publicado>`.

---

## ⚙️ Variables de Entorno

### API NestJS (`.env` / `.env.docker`)

Validación estricta al arranque mediante **Joi** en [`src/app.module.ts`](./src/app.module.ts).

| Variable | Requerido | Valor por defecto | Descripción |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `development`, `test` o `production`. |
| `PORT` | No | `3000` | Puerto interno HTTP de la API. |
| `DB_HOST` | **Sí** | - | Host de PostgreSQL (`localhost` en local, `db` en Compose). |
| `DB_PORT` | No | `5432` | Puerto de PostgreSQL. |
| `DB_NAME` | **Sí** | - | Nombre de la base de datos (ej. `coursehub`). |
| `DB_USER` | **Sí** | - | Usuario de PostgreSQL. |
| `DB_PASSWORD` | **Sí** | - | Contraseña de PostgreSQL (obligatoria y no vacía en producción). |
| `JWT_SECRET` | **Sí** | - | Secreto JWT de al menos 32 caracteres. Nunca subir a Git. |
| `JWT_EXPIRES_IN` | No | `15m` | Expiración del token JWT. |
| `CORS_ORIGINS` | No | `http://localhost:5173` | Lista separada por comas de orígenes CORS permitidos. |
| `PUBLIC_API_URL` | No | - | URL pública registrada como servidor en Swagger. |
| `DEMO_SEED_PASSWORD` | No | - | Opcional (>=8 caracteres). Si se define, crea cuentas demo locales (`admin@coursehub.local`, `teacher@coursehub.local`, `student@coursehub.local`) y datos iniciales de muestra. |

### Cliente Web (`client/.env`) y Docker Compose (`.env.docker`)

| Variable | Donde se usa | Valor ejemplo | Descripción |
|---|---|---|---|
| `VITE_API_BASE_URL` | Cliente Vite (build/dev) | `http://localhost:3000` (local) / `http://localhost:3001` (Docker) | URL base de la API consumida por `httpClient.ts`. |
| `API_HOST_PORT` | `compose.yaml` | `3001` | Puerto del host expuesto para la API en Docker. |
| `CLIENT_HOST_PORT` | `compose.yaml` | `5173` | Puerto del host expuesto para el cliente Nginx en Docker. |

---

## 🗄️ Base de Datos y Migraciones

- **Desarrollo (`NODE_ENV=development`) y pruebas (`NODE_ENV=test`)**: TypeORM usa `synchronize: true` para iteración rápida y limpieza por suite e2e.
- **Producción (`NODE_ENV=production`)**: `synchronize` está **desactivado** (`false`) y `migrationsRun: true` ejecuta automáticamente las migraciones pendientes al arrancar la API.
- **Migración inicial**: [`src/database/migrations/1700000000000-InitialSchema.ts`](./src/database/migrations/1700000000000-InitialSchema.ts) crea de forma idempotente `users_role_enum`, `users`, `courses`, `students` y `enrollments`.
- **Comandos manuales de migración** (configurados en [`src/database/data-source.ts`](./src/database/data-source.ts)):
  ```powershell
  npm run migration:show
  npm run migration:run
  npm run migration:revert
  ```

---

## 🚀 Procedimiento Único de Inicio (Docker Compose)

Este es el flujo reproducible recomendado para levantar **PostgreSQL + API NestJS + Cliente Web React** desde una copia limpia del repositorio:

1. **Clonar el repositorio y preparar variables de entorno**:
   ```powershell
   git clone https://github.com/NikolaiR8/Aplicacion-Servidores-Web.git
   cd Aplicacion-Servidores-Web
   Copy-Item .env.docker.example .env.docker
   ```
2. **Editar `.env.docker`**:
   - Reemplaza `DB_PASSWORD` por una contraseña local de práctica.
   - Reemplaza `JWT_SECRET` por una cadena aleatoria de al menos 32 caracteres.
   - *(Opcional para demostración rápida)* Define `DEMO_SEED_PASSWORD` (mínimo 8 caracteres) para que la API cree automáticamente las cuentas `admin@coursehub.local`, `teacher@coursehub.local` y `student@coursehub.local`, además de cursos y estudiantes de ejemplo.
3. **Construir e iniciar los tres contenedores**:
   ```powershell
   docker compose --env-file .env.docker up --build -d
   ```
4. **Verificar que todos los servicios estén saludables (`healthy`)**:
   ```powershell
   docker compose --env-file .env.docker ps
   ```
5. **Acceder a la solución**:
   - **Cliente Web**: `http://localhost:5173`
   - **API**: `http://localhost:3001/v1/`
   - **Swagger**: `http://localhost:3001/api/docs`
6. **Detener los contenedores** (conservando los datos en el volumen):
   ```powershell
   docker compose --env-file .env.docker down
   ```
   *(Para reiniciar la base desde cero, agrega `--volumes`.)*

---

## 💻 Ejecución en Desarrollo Local (sin Docker)

1. **Instalar dependencias y configurar variables**:
   ```powershell
   npm ci
   Copy-Item .env.example .env
   Set-Location client
   npm ci
   Copy-Item .env.example .env
   Set-Location ..
   ```
2. **Iniciar la API NestJS** (en terminal 1, con PostgreSQL activo y `.env` configurado):
   ```powershell
   npm run start:dev
   ```
3. **Iniciar el Cliente React + Vite** (en terminal 2):
   ```powershell
   Set-Location client
   npm run dev
   ```
4. Abrir `http://localhost:5173` en el navegador.

---

## 🧪 Pruebas y Verificación Continua (CI)

El workflow [`.github/workflows/quality.yml`](./.github/workflows/quality.yml) se ejecuta en cada `push` y `pull_request` a `main` con tres trabajos:
1. **`verify` (API)**: `npm ci`, `npm audit --omit=dev --audit-level=moderate`, `npm run lint`, `npm run test` (Vitest), `npm run test:unit:jest` (Jest reglas de negocio), `npm run test:e2e` (Jest + Supertest contra PostgreSQL 16) y `npm run build`.
2. **`verify-client` (Cliente Web)**: `npm ci`, `npm run typecheck`, `npm run test` (Vitest + Testing Library) y `npm run build` en `client/`.
3. **`verify-compose` (Contenedores)**: `docker compose --env-file .env.docker.example config`.

Para ejecutar todas las comprobaciones localmente:
```powershell
# API
npm ci
npm run lint
npm run test
npm run test:unit:jest
npm run build

# E2E (requiere PostgreSQL y base coursehub_test)
$env:E2E_DB_HOST = "localhost"
$env:E2E_DB_PORT = "5432"
$env:E2E_DB_NAME = "coursehub_test"
$env:E2E_DB_USER = "postgres"
$env:E2E_DB_PASSWORD = "TU_PASSWORD_LOCAL"
npm run test:e2e

# Cliente Web
Set-Location client
npm ci
npm run typecheck
npm run test
npm run build
```

---

## ☁️ Despliegue en la Nube (Render / Vercel)

El repositorio incluye configuraciones listas para despliegue público:

- **Opción A · Todo en Render ([`render.yaml`](./render.yaml))**:
  1. Conecta el repositorio en Render usando *New → Blueprint* y selecciona `render.yaml`.
  2. Render aprovisionará la base PostgreSQL (`coursehub-db`), el servicio Node (`coursehub-api`) y el sitio estático (`coursehub-client`).
  3. Configura `CORS_ORIGINS` y `PUBLIC_API_URL` en `coursehub-api`, y `VITE_API_BASE_URL` en `coursehub-client` con la URL HTTPS asignada a la API.
  4. Al iniciar `coursehub-api` con `NODE_ENV=production`, las migraciones de TypeORM se ejecutan automáticamente (`migrationsRun: true`).

- **Opción B · API en Render/Railway + Cliente en Vercel ([`client/vercel.json`](./client/vercel.json))**:
  1. Despliega la raíz del repo como servicio Node (`npm ci && npm run build`, arranque `npm run start:prod`).
  2. En Vercel, importa el repositorio con **Root Directory = `client`**, **Framework = Vite**, y define `VITE_API_BASE_URL=https://<url-de-tu-api>`.
  3. Actualiza `CORS_ORIGINS` en la API con la URL de Vercel (`https://<tu-proyecto>.vercel.app`).

---

## 👥 Integrantes y Responsabilidades

| Integrante | Responsabilidades en el proyecto | Evidencia en repositorio / commits |
|---|---|---|
| Nikolái Molina | Arquitectura NestJS, seguridad JWT/RBAC, migraciones y despliegue API | `src/auth/`, `src/database/`, `Dockerfile` |
| Erick Vilela | Cliente React + Vite + TypeScript, Context API, cliente Fetch y manejo de errores | `client/src/api/`, `client/src/context/`, `client/src/pages/` |
| Germán Frías | Contenedores Docker Compose, pruebas unitarias/e2e y pipeline CI GitHub Actions | `compose.yaml`, `test/`, `.github/workflows/quality.yml` |
| Diogo Sánchez | Documentación Swagger/README, validación de flujos e informe final | `src/common/configure-swagger.ts`, `README.md`, `docs/` |