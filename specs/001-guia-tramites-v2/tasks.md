# Tareas: Guía de Trámites v2

**Entrada**: [spec.md](./spec.md), [plan.md](./plan.md), [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md)
**Formato**: `[ID] [P?] [Historia] Descripción` — `[P]` = se puede hacer en paralelo (archivos distintos, sin dependencias).
**Pruebas**: se incluyen porque la constitución (principio VIII) las exige.

## Fase 1: Preparación

- [X] T001 Crear la estructura `frontend/`, `backend/`, `database/`, `specs/` según plan.md
- [X] T002 [P] Inicializar Vite + React + React Router + Tailwind en `frontend/` con `preflight: false` y tema de Tailwind sobre las variables de `estilos.css`
- [X] T003 [P] Copiar `css/estilos.css` sin cambios a `frontend/src/styles/estilos.css`
- [X] T004 [P] Configurar el proxy de Vite `/api → http://localhost:8000` para desarrollo

## Fase 2: Base común (bloquea todas las historias)

- [X] T005 Escribir `database/generar-sql.php` que lea `data/*.json` y genere esquema, datos y usuarios de prueba
- [X] T006 Generar `database/guia_tramites.sql` e importarlo en una base local para verificar
- [X] T007 [P] Núcleo del backend en `backend/app/Core/`: `Config`, `Database` (PDO), `Request`, `Response`, `Router`, `HttpException`, `Validator`
- [X] T008 [P] `backend/app/Core/Jwt.php` (HS256) y `backend/app/Core/Auth.php` (cookie, sesión revocable, rol, CSRF)
- [X] T009 `backend/public/index.php` (front controller), `backend/routes.php`, `backend/.htaccess`
- [X] T010 [P] Modelo `Auditoria` y vista base `backend/app/Views/View.php`
- [X] T011 [P] Cliente HTTP `frontend/src/services/api.js` con cabecera anti-CSRF y manejo de 401/403

## Fase 3: Historia 1 — Guía pública igual que la versión 1 (P1) 🎯 MVP

**Objetivo**: la guía en React, alimentada por la API, idéntica a la versión 1.
**Prueba independiente**: comparar capturas de la versión 1 y la versión 2 (CE-01).

- [X] T012 [P] [US1] Modelos `Configuracion`, `Categoria`, `Tramite`, `MpaProceso` en `backend/app/Models/`
- [X] T013 [US1] `GuiaController::index` → `GET /api/guia` con la misma forma que los JSON originales (RF-02)
- [X] T014 [P] [US1] Portar funciones puras de `app.js` a `frontend/src/models/` (`catalogo`, `buscador`, `rutas`, `formato`, `fut`, `tramite`)
- [X] T015 [P] [US1] Pruebas Vitest de buscador, costos de rutas y días hábiles en `frontend/src/models/*.test.js`
- [X] T016 [US1] Controladores `GuiaContext`, `ListaContext`, `SheetContext`, `ToastContext` en `frontend/src/controllers/`
- [X] T017 [US1] Vistas `Navbar`, `Hero`, `Perfiles`, `Catalogo`, `Rutas`, `Glosario`, `Visita`, `Dock`, `Sheet` en `frontend/src/views/guia/`
- [X] T018 [US1] Vistas de la ventana flotante: `FichaTramite`, `FichaRuta`, `MiLista`, `FutFormulario`, `FutVistaPrevia`, `FutPapel`
- [X] T019 [US1] Enlaces directos `#slug` y `#ruta-id`, botón Atrás, Escape, foco atrapado, impresión del FUT
- [X] T020 [US1] Prueba Playwright de comparación visual versión 1 vs versión 2 (escritorio y celular)

## Fase 4: Historia 2 — Inicio de sesión con DNI (P1)

- [X] T021 [P] [US2] Modelos `Usuario`, `Sesion`, `IntentoLogin`
- [X] T022 [US2] `AuthController`: login, logout, yo, cambiar-password (RF-07 a RF-11)
- [X] T023 [US2] Pruebas de API: login correcto, DNI inválido, contraseña incorrecta, bloqueo por intentos, usuario inactivo, logout revoca
- [X] T024 [US2] `AuthContext` y `LoginPage` (Tailwind) con cambio de contraseña obligatorio
- [X] T025 [US2] Enlace "Ingresar" / "Mis trámites" / "Panel" en la barra de navegación

## Fase 5: Historia 3 — Mis trámites y checklist (P2)

- [X] T026 [P] [US3] Modelo `Registro` (estados, historial, días hábiles) y vista `RegistroView`
- [X] T027 [US3] `RegistroController` y `PerfilController` (RF-13 a RF-20)
- [X] T028 [US3] Pruebas de API: crear, importar sin duplicar, marcar requisitos, cambiar estado, aislamiento entre estudiantes (404)
- [X] T029 [US3] `ListaContext` en modo servidor: lista = registros, importación de la lista local al iniciar sesión
- [X] T030 [US3] Checklist de la ficha sincronizado con el registro; FUT precargado desde el perfil
- [X] T031 [US3] `MisTramitesPage`: tarjetas por registro, estado, recibo, expediente, fecha, notas, historial

## Fase 6: Historia 4 — CRUD de trámites (P2)

- [X] T032 [US4] `Admin\TramiteController` (listar, ver, crear, editar, eliminar, UIT) con auditoría (RF-21 a RF-24, RF-28)
- [X] T033 [US4] Pruebas de API: 401/403, crear, código duplicado 409, validación 422, editar, eliminar con registros 409, eliminar sin registros 204
- [X] T034 [US4] `AdminLayout`, `PanelPage` (indicadores), `TramitesPage` (tabla, filtros, paginación), `TramiteForm` (crear/editar, requisitos ordenables, calcular costo por UIT)

## Fase 7: Historia 5 — Usuarios y registros (P3)

- [X] T035 [US5] `Admin\UsuarioController` (listar, crear, editar, restablecer contraseña, último administrador) y `Admin\RegistroController`
- [X] T036 [US5] Pruebas de API: DNI duplicado, último administrador, desactivar revoca sesiones, cambio de estado con observación
- [X] T037 [US5] `UsuariosPage`, `UsuarioForm`, `RegistrosPage`, `AuditoriaPage`

## Fase 8: Pulido y despliegue

- [X] T038 Recorrido Playwright completo: visitante → login estudiante → checklist → login admin → CRUD → ver en guía
- [X] T039 [P] `quickstart.md` con despliegue en cPanel y `README.md`
- [X] T040 [P] `checklists/requirements.md` con la trazabilidad RF → código → prueba

## Dependencias

- Fase 2 bloquea todo. US1 y US2 pueden avanzar en paralelo después de la Fase 2.
- US3 depende de US2 (sesión). US4 y US5 dependen de US2 (rol administrador).
