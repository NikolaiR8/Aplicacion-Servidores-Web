# CourseHub API - Aplicaciones para el Servidor Web

API RESTful desarrollada con **NestJS**, **TypeORM** y **PostgreSQL** para la gestión académica de cursos, estudiantes y matrículas. Proyecto Integrador · Etapa 3, sobre la base de las etapas anteriores.

El informe Word de la Etapa 3 está en [`docs/Proyecto-Integrador-Etapa-3-CourseHub.docx`](./docs/Proyecto-Integrador-Etapa-3-CourseHub.docx). Sustituye los campos de nombres del grupo y agrega las capturas requeridas antes de entregarlo.

### Registro de cambios · Etapa 3

- Se documentaron permisos explícitos para cursos, estudiantes, matrículas y roles de usuario, además de conservar la regla de propiedad del docente en la actualización de cursos.
- Se habilitó Swagger/OpenAPI con autenticación Bearer, DTOs, parámetros, ejemplos y respuestas en `http://localhost:3000/api/docs`.
- Se añadieron pruebas unitarias Jest de reglas de matrículas y pruebas e2e de validación, registro/login, roles, propiedad y documentación.
- Se mantuvieron el filtro global de errores, `ValidationPipe`, el interceptor de tiempo y la suite de Vitest existente.

La consigna no incluye observaciones individualizadas del docente sobre las etapas anteriores. Si el grupo recibió comentarios por separado, deben añadirse y resolverse antes de entregar.

---

## 📋 Requisitos del Sistema

- **Node.js**: Versión 20.x o 22.x LTS.
- **npm**: Versión 10.x o superior.
- **PostgreSQL**: Versión 14 o superior en ejecución local o remota.

---

## 🚀 Instalación y Puesta en Marcha

### 1. Clonar el repositorio e instalar dependencias
```bash
git clone <URL_DEL_REPOSITORIO>
cd Aplicacion-Servidores-Web
npm install
```

### 2. Configurar las variables de entorno
Copia la plantilla `.env.example` a un archivo local `.env`:

En Windows (PowerShell):
```powershell
Copy-Item .env.example .env
```

En Linux / macOS:
```bash
cp .env.example .env
```

Edita el archivo `.env` recién creado con tus credenciales locales de PostgreSQL.

> [!WARNING]
> **ADVERTENCIA DE SEGURIDAD CRÍTICA:**  
> El archivo `.env` contiene credenciales sensibles y **NUNCA debe compartirse, enviarse a terceros ni incluirse en el repositorio de Git**. Se encuentra protegido e ignorado explícitamente en el archivo `.gitignore`. Solo se versiona la plantilla `.env.example` con valores ficticios.

### 3. Variables de Entorno Requeridas

La aplicación valida de forma estricta las variables de entorno al iniciar mediante un esquema **Joi** en `ConfigModule.forRoot`:

| Variable | Tipo | Requerido | Valor por defecto | Descripción |
|---|---|---|---|---|
| `NODE_ENV` | `string` | No | `'development'` | Ambiente de ejecución (`'development'`, `'test'`, `'production'`). |
| `PORT` | `number` | No | `3000` | Puerto en el que la API escucha peticiones. |
| `DB_HOST` | `string` | **Sí** | - | Dirección del servidor PostgreSQL (ej. `localhost`). |
| `DB_PORT` | `number` | No | `5432` | Puerto de conexión a PostgreSQL. |
| `DB_NAME` | `string` | **Sí** | - | Nombre de la base de datos (ej. `coursehub`). |
| `DB_USER` | `string` | **Sí** | - | Usuario de la base de datos (ej. `postgres`). |
| `DB_PASSWORD` | `string` | Condicional | - | Contraseña. Opcional/vacía en desarrollo local, pero **obligatoria y no vacía** si `NODE_ENV=production`. |
| `JWT_SECRET` | `string` | **Sí** | - | Clave secreta para la firma y verificación de tokens JWT (mínimo 32 caracteres). Nunca compartir ni versionar en Git. |
| `JWT_EXPIRES_IN` | `string` | No | `'15m'` | Tiempo de vida de los access tokens emitidos (ej. `'15m'`, `'1h'`). |

### 4. Política de Sincronización TypeORM por Ambiente

- **En desarrollo (`NODE_ENV=development`)**: `synchronize: true` está habilitado para generar y sincronizar automáticamente las tablas (`students`, `courses`, `enrollments`) a partir de las entidades.
- **En producción o pruebas (`NODE_ENV=production` / `test`)**: `synchronize: false` se desactiva estrictamente para evitar pérdidas accidentales de datos o modificaciones destructivas en esquemas productivos.

### 5. Iniciar la Aplicación

```bash
# Modo desarrollo con recarga automática
npm run start:dev

# Modo producción
npm run build
npm run start:prod
```

### 6. Documentación interactiva OpenAPI

Con la API en ejecución, abre `http://localhost:3000/api/docs` en un navegador. El contrato JSON está disponible en `http://localhost:3000/api/docs-json`. La documentación incluye modelos de entrada, parámetros de consulta, ejemplos de respuestas, errores HTTP y el esquema Bearer JWT.

Para probar una operación protegida desde Swagger:

1. Ejecuta `POST /auth/login` con una cuenta de prueba y copia el valor `accessToken` de la respuesta.
2. Pulsa **Authorize** en la parte superior de Swagger.
3. Pega el token sin escribir la palabra `Bearer`; Swagger agrega el prefijo.
4. Pulsa **Authorize**, cierra el diálogo y ejecuta la operación.
5. No publiques ni incluyas el token en capturas o archivos versionados.

### 7. Ejecutar Pruebas Unitarias

```bash
# Suite completa
npm run test

# Caso de uso y controlador de cursos
npm run test -- src/courses/use-cases/update-course.use-case.spec.ts src/courses/courses.controller.spec.ts

# Reglas de negocio de matrículas con Jest y repositorios simulados
npm run test:unit:jest

# Cobertura
npm run test:cov
```

La suite general existente usa **Vitest**. Además, `npm run test:unit:jest` ejecuta pruebas unitarias **Jest** del servicio de matrículas con repositorios simulados. Las pruebas de `UpdateCourseUseCase` simulan `CourseRepository`; las de `CoursesController` simulan el caso de uso. Ninguna de estas pruebas unitarias inicia HTTP ni requiere PostgreSQL.

La suite del caso de uso comprueba actualización del docente propietario y de un administrador, `404` para curso inexistente y `403` para docente ajeno, verificando además que los casos rechazados no llaman a `save`. La suite del controlador comprueba la delegación de id, DTO e identidad y que los errores del caso de uso se propaguen.

### 8. Ejecutar pruebas end-to-end

Las pruebas e2e usan PostgreSQL real, pero solo con una base dedicada cuyo nombre termina en `_test`. Nunca configures aquí la base de desarrollo o producción. La configuración de prueba se niega a iniciar si falta alguna variable `E2E_DB_*` o si el nombre no termina en `_test`. El esquema se sincroniza y las tablas de matrículas, cursos y usuarios se limpian antes de cada caso y al finalizar.

#### Preparar una base local (una sola vez)

Crea una base vacía llamada `coursehub_test` en tu servidor PostgreSQL. Desde pgAdmin, conéctate al servidor local, abre Query Tool sobre la base `postgres` y ejecuta:

```sql
CREATE DATABASE coursehub_test;
```

Si ya existe `coursehub_test`, no vuelvas a ejecutar esa sentencia. No uses la base `coursehub` de desarrollo como base e2e.

#### Configurar PowerShell y ejecutar e2e

En una terminal PowerShell situada en la raíz del proyecto, define estas variables. Cambia `REEMPLAZA_CON_TU_PASSWORD_LOCAL` por la contraseña del usuario PostgreSQL local; no la guardes en el repositorio ni en capturas.

```powershell
$env:E2E_DB_HOST = "localhost"
$env:E2E_DB_PORT = "5432"
$env:E2E_DB_NAME = "coursehub_test"
$env:E2E_DB_USER = "postgres"
$env:E2E_DB_PASSWORD = "REEMPLAZA_CON_TU_PASSWORD_LOCAL"
npm run test:e2e
```

El conjunto cubre la ruta pública `GET /courses`, el contrato OpenAPI, registro/login y `/auth/me`, DTO inválido (`400`), ruta protegida sin token (`401`), rol insuficiente (`403`), docente no propietario (`403`) y docente propietario (`200`). Cada caso limpia y prepara datos exclusivos de prueba; el teardown también elimina los datos. Las pruebas e2e usan Jest y Supertest.

El e2e sustituye únicamente el rate limiter por un adaptador de prueba sin límites en [`test/e2e-throttler.module.ts`](./test/e2e-throttler.module.ts), porque el paquete actual de throttling CommonJS no carga en Jest junto con NestJS 12 ESM en Node 22. Los guards JWT/roles, el caso de uso y PostgreSQL sí son reales; esta suite no pretende volver a probar la limitación de solicitudes.

### 9. Verificaciones locales equivalentes a CI

Desde la raíz del repositorio ejecuta, en este orden:

```powershell
npm ci
npm audit --omit=dev --audit-level=moderate
npm run lint
npm run test
npm run test:unit:jest
npm run test:e2e
npm run build
```

`npm run test:e2e` requiere que PostgreSQL esté activo, exista `coursehub_test` y estén definidas las variables `E2E_DB_*` en esa misma terminal. El workflow de GitHub Actions crea un servicio PostgreSQL temporal y ejecuta estas verificaciones automáticamente en cada `push` y `pull_request` dirigido a `main`.

El workflow ejecuta `npm audit --omit=dev --audit-level=moderate` y falla si encuentra avisos moderados o superiores en dependencias de producción. Para revisar también las herramientas de desarrollo, ejecuta `npm audit`; ese informe puede incluir avisos que no bloquean el workflow. Revisa los paquetes afectados y su compatibilidad antes de actualizarlos, y evita aplicar `npm audit fix --force` sin evaluar el cambio.

---

## 📌 Catálogo de Endpoints

| Método | Endpoint | Acceso | Descripción / parámetros |
|---|---|---|---|
| `GET` | `/` | Público | Mensaje de estado |
| `GET` | `/welcome` | Público | Mensaje de bienvenida |
| `GET` | `/courses` | Público | Lista paginada; `page`, `limit`, `sortBy`, `order`, `level` |
| `GET` | `/courses/:id` | Público | Detalle de curso |
| `POST` | `/courses` | JWT: `admin`, `teacher` | Crear curso; `title`, `level` |
| `PATCH` | `/courses/:id` | JWT: `admin`, docente propietario | Actualizar curso; campos opcionales `title`, `level` |
| `DELETE` | `/courses/:id` | JWT: `admin` | Eliminar curso |
| `GET` | `/students` | JWT: `admin`, `teacher` | Lista; `career`, `semester`, `isActive` |
| `GET` | `/students/:id` | JWT: `admin`, `teacher` | Detalle de estudiante |
| `POST` | `/students` | JWT: `admin` | Crear estudiante; campos documentados en Swagger |
| `PATCH` | `/students/:id` | JWT: `admin` | Actualizar estudiante |
| `PATCH` | `/students/:id/status` | JWT: `admin` | Cambiar estado con cuerpo `{ "isActive": boolean }` |
| `DELETE` | `/students/:id` | JWT: `admin` | Eliminar estudiante activo |
| `GET` | `/enrollments` | JWT: `admin`, `teacher` | Lista; `search`, `studentId`, `courseId`, `activeOnly`, `page`, `limit` |
| `GET` | `/students/:studentId/enrollments` | JWT: `admin`, `teacher` | Matrículas del estudiante |
| `GET` | `/courses/:courseId/enrollments` | JWT: `admin`, `teacher` | Matrículas del curso |
| `POST` | `/enrollments` | JWT: `admin`, `teacher` | Crear; `studentId`, `courseId` |
| `DELETE` | `/enrollments/:id` | JWT: `admin`, `teacher` | Cancelar matrícula |
| `POST` | `/auth/register` | Público | Registrar usuario estudiante |
| `POST` | `/auth/login` | Público | Inicio de sesión; entrega JWT |
| `GET` | `/auth/me` | JWT válido | Perfil autenticado |
| `POST` | `/users` | Público | Crear usuario estudiante (alternativa de registro) |
| `PATCH` | `/users/:id/role` | JWT: `admin` | Cambiar el rol |

---

### 🔐 Contrato de Autenticación (`POST /auth/login`) · Sesión 17

Valida las credenciales del usuario con **bcrypt** y, tras una comprobación exitosa, emite un **JSON Web Token (JWT)** de acceso temporal con una carga útil mínima.

- **Entrada (`POST /auth/login`)**:
  ```json
  {
    "email": "ana@example.com",
    "password": "PasswordSegura123!"
  }
  ```
- **Salida Exitosa (`200 OK`)**:
  ```json
  {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "email": "ana@example.com",
      "createdAt": "2026-10-27T18:00:00.000Z"
    }
  }
  ```
- **Estructura del Payload JWT emitido (`JwtPayload`)**:
  - `sub`: Identificador numérico del usuario (`user.id`).
  - `email`: Correo institucional/personal normalizado.
  - `iat`: Timestamp de emisión (añadido automáticamente por la librería).
  - `exp`: Timestamp de expiración (calculado según `JWT_EXPIRES_IN`, aprox. 15 minutos).
- **Caducidad aproximada**: 15 minutos (`15m`).
- **Respuesta ante Credenciales Inválidas (`401 Unauthorized`)**:
  ```json
  {
    "statusCode": 401,
    "message": "Credenciales inválidas",
    "error": "Unauthorized"
  }
  ```
  *(Devuelve 401 tanto para contraseña errónea como para usuario inexistente, sin emitir ningún token)*.
- **Advertencia de Seguridad**:
  - Un token JWT está **firmado, no cifrado**. Su carga útil (payload) puede ser decodificada y leída por cualquiera que tenga acceso al token (Base64Url).
  - **NUNCA** incluir datos sensibles en el payload (como `password`, `passwordHash`, números bancarios o secretos de entorno).
  - Los tokens son credenciales vivas: **NUNCA** compartas ni publiques tokens en repositorios, capturas públicas o chats. Trátalos con la misma confidencialidad que una sesión activa.

---

## 🛡️ Reglas de Negocio e Integridad

1. **Matrícula única por pareja estudiante–curso**: Se impide que un mismo estudiante se matricule más de una vez en el mismo curso (Restricción `@Unique(['student', 'course'])` y validación en servicio que responde `409 Conflict`).
2. **Estudiante inexistente o curso inexistente**: Se rechaza con `404 Not Found`.
3. **Estudiante inactivo**: No se permite matricular a estudiantes cuyo estado `isActive` sea `false` (responde `400 Bad Request`).
4. **Correo único**: El correo institucional de los estudiantes no puede repetirse (`409 Conflict`).
5. **Protección contra inyección SQL**:
   - `sortBy`: Protegido mediante lista blanca `@IsIn(['id', 'title', 'level'])`.
   - `search`: Parametrizado mediante comodines `:search` en el `QueryBuilder` de TypeORM (`ILIKE :search`).

---

## 🔐 Autorización y seguridad

### Roles y propiedad

- Las cuentas nuevas reciben `student` por defecto.
- `admin` puede crear, actualizar y eliminar cursos.
- `teacher` puede crear cursos y actualizar únicamente los cursos cuyo `createdByUserId` coincide con su identidad.
- `student` no puede realizar operaciones de creación, actualización o eliminación.
- `DELETE /courses/:id` es una operación exclusiva de administradores.
- La consulta de estudiantes está limitada a `admin` y `teacher`; crear, modificar, cambiar el estado o eliminar estudiantes requiere `admin`.
- La consulta y gestión de matrículas requiere `admin` o `teacher`.
- El registro y login permanecen públicos. El login admite como máximo 5 intentos por minuto por cliente.

### HTTP, CORS y HTTPS

- CORS admite únicamente los valores de `CORS_ORIGINS`. CORS no reemplaza JWT ni autorización.
- Las rutas protegidas devuelven `401` sin una identidad JWT válida y `403` con una identidad que carece del permiso requerido.
- La API debe ejecutarse detrás de HTTPS/TLS en producción. El secreto JWT y las credenciales de base de datos solo pueden vivir en variables de entorno.

## 🏗️ Arquitectura y componentes transversales

- `RequestLoggerMiddleware` registra método, ruta, estado y duración sin registrar cabeceras, tokens ni cuerpos.
- `HttpErrorFilter` aplica una respuesta uniforme; los errores internos no exponen trazas ni datos de infraestructura.
- `TimingInterceptor` mide el tiempo de respuesta de forma centralizada.
- `ValidationPipe` y `ParseIntPipe` validan entradas antes del controlador.
- La actualización de cursos pasa por `UpdateCourseUseCase`; la regla de propiedad vive fuera de HTTP y TypeORM.
- `COURSE_REPOSITORY` es el puerto pequeño del caso de uso y `TypeOrmCourseRepository` es el adaptador de persistencia.

---

## 📦 Colecciones de Demostración y Pruebas

Para reproducir la evaluación completa de la Etapa 2 se incluyen:
- **Colección Postman exportable**: [`postman/CourseHub_Etapa02.postman_collection.json`](./postman/CourseHub_Etapa02.postman_collection.json)
- **Archivo REST Client (VS Code)**: [`coursehub-etapa02.http`](./coursehub-etapa02.http)
- **Script sembrador de datos**: `node scripts/seed.js` (requiere que el servidor esté encendido).