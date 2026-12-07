# Plan de implementación: Guía de Trámites v2

**Rama**: `001-guia-tramites-v2` · **Fecha**: 2026-12-03 · **Especificación**: [spec.md](./spec.md)

## Resumen

Se reescribe la guía estática (HTML + CSS + JS) como una aplicación **React + Vite + Tailwind** que consume una **API REST en PHP** organizada en **Modelo–Vista–Controlador**, con datos en **MySQL de cPanel**. La guía pública conserva su diseño reutilizando `estilos.css` sin cambios; las pantallas nuevas (login, Mis trámites, panel de administración) usan Tailwind con los mismos colores y tipografías. Los JSON actuales pasan a la base mediante un script SQL generado automáticamente.

## Contexto técnico

| Aspecto | Decisión |
| --- | --- |
| Lenguajes | JavaScript (ES2022, JSX) en el frontend; PHP 8.1+ en el backend |
| Dependencias principales | React 18, React Router 6, Vite 5, Tailwind CSS 3; PHP sin framework ni Composer (autoload propio) |
| Almacenamiento | MySQL 5.7+ / MariaDB 10.4+, `utf8mb4_unicode_ci`, InnoDB |
| Pruebas | `php tests/run.php` (pruebas de integración de la API contra una base de prueba); Vitest para la lógica pura del frontend; Playwright para el recorrido completo y la comparación visual |
| Plataforma destino | Hosting compartido cPanel (Apache + `mod_rewrite`), dominio del instituto |
| Tipo de proyecto | Web: `frontend/` + `backend/` |
| Metas de rendimiento | Guía pública: 1 sola petición de datos (`GET /api/guia`, ~120 KB sin comprimir); respuestas de la API < 300 ms |
| Restricciones | Sin procesos permanentes en el servidor; sin Composer en producción; la guía pública no cambia visualmente |
| Escala | ~100 trámites, cientos a pocos miles de estudiantes, decenas de administradores |

## Verificación de la constitución

| Principio | Cumplimiento en este plan |
| --- | --- |
| I. La especificación manda | `spec.md` → `plan.md` → `tasks.md`; tareas y pruebas citan `RF-xx` |
| II. La guía pública no cambia | `estilos.css` se importa tal cual; los componentes React reproducen el mismo HTML y clases; Tailwind con `preflight: false`; prueba de comparación visual (CE-01) |
| III. MVC | Backend: `app/Models`, `app/Controllers`, `app/Views`; frontend: `src/models` + `src/services`, `src/controllers`, `src/views` |
| IV. Seguridad | bcrypt, JWT HS256 en cookie HttpOnly/Secure/SameSite=Strict, sesiones revocables, cabecera anti-CSRF, PDO con parámetros, control de rol y propiedad en cada endpoint, límite de intentos |
| V. Auditoría | `App\Models\Auditoria::registrar()` en cada acción de escritura del panel y en el login |
| VI. Compatible con cPanel | PHP puro + MySQL; un `.htaccess` enruta todo a `public/index.php`; el frontend es estático |
| VII. Fuente documental | La API entrega TUPA y MPA por separado; el frontend aplica la misma regla de la versión 1 |
| VIII. Calidad verificable | Pruebas de API, Vitest y Playwright; SQL generado desde los JSON (`database/generar-sql.php`) |

**Resultado**: aprobado, sin excepciones.

## Arquitectura

```text
Navegador ──HTTPS──▶ Apache (cPanel)
                      ├── /            → frontend/dist (React, archivos estáticos)
                      └── /api/*       → backend/public/index.php (front controller)
                                            Router → Middleware (auth, rol, CSRF)
                                                   → Controlador → Modelo (PDO) → MySQL
                                                   ← Vista (JSON)
```

### MVC en el backend (PHP)

| Capa | Carpeta | Responsabilidad |
| --- | --- | --- |
| Modelo | `backend/app/Models` | Una clase por entidad (`Tramite`, `Usuario`, `Registro`, `Sesion`, `Configuracion`, `MpaProceso`, `Categoria`, `Auditoria`, `IntentoLogin`). Único lugar con SQL. Reglas de negocio (transiciones, días hábiles, último administrador). |
| Vista | `backend/app/Views` | Convierte filas de la base (snake_case) en la forma pública de la API (camelCase) y oculta campos sensibles (`password_hash`). |
| Controlador | `backend/app/Controllers` | `GuiaController`, `AuthController`, `PerfilController`, `RegistroController`, `Admin\TramiteController`, `Admin\UsuarioController`, `Admin\RegistroController`, `Admin\PanelController`. Validan la entrada con `Core\Validator` y responden con `Core\Response`. |
| Núcleo | `backend/app/Core` | `Router`, `Request`, `Response`, `Database`, `Jwt`, `Auth`, `Validator`, `HttpException`, `Config`. |

### MVC en el frontend (React)

| Capa | Carpeta | Contenido |
| --- | --- | --- |
| Modelo | `src/models` | Lógica pura portada de `app.js`: normalización del catálogo, buscador, rutas y costos, pasos, FUT, días hábiles, estados de registro. |
| Modelo (servicios) | `src/services` | Cliente HTTP (`api.js`) y servicios por recurso (`guiaService`, `authService`, `registrosService`, `adminService`). |
| Controlador | `src/controllers` | `AuthContext` (sesión), `GuiaContext` (catálogo y filtros), `ListaContext` (lista local o registros del servidor), `SheetContext` (ventana flotante), `ToastContext`. |
| Vista | `src/views` | `guia/*` (mismo HTML que la versión 1), `auth/LoginPage`, `estudiante/MisTramitesPage`, `admin/*`. |

### Autenticación

1. `POST /api/auth/login` con `{dni, password}` → el modelo `Usuario` verifica con `password_verify`; se crea una fila en `sesiones` (`jti`) y se envía la cookie `guia_token` con un JWT (`sub`, `rol`, `jti`, `exp` = 8 h).
2. Cada petición protegida: `Core\Auth` valida firma y vencimiento, que la sesión no esté revocada y que el usuario siga activo.
3. Toda petición que modifica datos debe traer la cabecera `X-Requested-With: XMLHttpRequest` (defensa CSRF junto con `SameSite=Strict`).
4. `POST /api/auth/logout` revoca la sesión y borra la cookie.

## Estructura del proyecto

```text
guia-tramites/
├── .specify/memory/constitution.md
├── specs/001-guia-tramites-v2/        spec, plan, research, data-model, contracts, quickstart, tasks, checklists
├── data/                              JSON originales (fuente del script SQL)
├── database/
│   ├── guia_tramites.sql              esquema + datos + usuarios de prueba (importar en phpMyAdmin)
│   └── generar-sql.php                regenera el script desde data/*.json
├── backend/                           se sube a public_html/api
│   ├── .htaccess                      enruta a public/index.php y bloquea app/ y config/
│   ├── public/index.php               front controller
│   ├── app/{Core,Models,Views,Controllers}
│   ├── config/config.example.php      copiar a config.php con las credenciales de cPanel
│   ├── routes.php
│   └── tests/
└── frontend/
    ├── public/.htaccess               reescritura para React Router
    ├── src/{models,services,controllers,views,styles}
    └── vite.config.js
```

**Decisión de estructura**: proyecto web con frontend y backend separados porque se despliegan distinto (archivos estáticos frente a PHP), pero bajo el mismo dominio para que la cookie de sesión funcione sin CORS.

## Seguimiento de complejidad

| Desviación | Por qué es necesaria | Alternativa más simple descartada porque… |
| --- | --- | --- |
| Configuración (rutas, glosario, buscador) como JSON dentro de la tabla `configuracion` | Son estructuras anidadas que la guía consume completas y que la especificación no pide editar desde el panel | Normalizarlas en 8 tablas más agrega complejidad sin un requisito que la use |
| Código de trámite inmutable tras crearlo | Las rutas, intenciones del buscador y procesos MPA lo referencian | Permitir cambiarlo obligaría a reescribir esas referencias en cascada |
