# Guía de Trámites – IESP Manuel Antonio Hierro Pozo (v2)

Guía pública de los 92 trámites del **TUPA 2026** y de los procesos del **Manual de Procesos Académicos (MPA) 2025–2031**, ahora con:

- **Cuentas**: los estudiantes ingresan con su **DNI** y una contraseña.
- **Mis trámites**: cada estudiante guarda su lista, marca los requisitos que ya tiene y registra el avance de cada trámite (pago en Caja, expediente de Mesa de partes, evaluación, respuesta).
- **Panel de administración**: CRUD completo de trámites, valor de la UIT, gestión de usuarios (estudiantes y administradores), seguimiento de registros y auditoría.

La guía pública se ve y funciona **igual que la versión 1** y no exige cuenta.

## Tecnología y arquitectura (MVC)

| Capa | Tecnología | Carpeta |
| --- | --- | --- |
| Vista | React 18 + Vite + Tailwind CSS (la guía reutiliza `estilos.css` original) | `frontend/src/views` |
| Controlador (frontend) | Contextos y hooks de React | `frontend/src/controllers` |
| Modelo (frontend) | Lógica pura portada de `app.js` y servicios de la API | `frontend/src/models`, `frontend/src/services` |
| Controlador (API) | PHP 8.1+, sin framework | `backend/app/Controllers` |
| Modelo (API) | PDO + reglas de negocio | `backend/app/Models` |
| Vista (API) | Respuestas JSON | `backend/app/Views` |
| Datos | MySQL / MariaDB (cPanel) | `database/guia_tramites.sql` |

Autenticación: JWT HS256 en cookie `HttpOnly` + `Secure` + `SameSite=Strict`, sesiones revocables en la base y cabecera anti-CSRF.

## Metodología: Spec-Driven Development (Spec Kit)

| Documento | Para qué |
| --- | --- |
| [`.specify/memory/constitution.md`](.specify/memory/constitution.md) | Principios que todo cambio debe cumplir |
| [`specs/001-guia-tramites-v2/spec.md`](specs/001-guia-tramites-v2/spec.md) | Qué hace el sistema: 5 historias, 29 requisitos (RF-01…RF-29), criterios de éxito |
| [`plan.md`](specs/001-guia-tramites-v2/plan.md) | Cómo se construye: arquitectura, verificación de la constitución |
| [`research.md`](specs/001-guia-tramites-v2/research.md) | Decisiones técnicas y alternativas descartadas |
| [`data-model.md`](specs/001-guia-tramites-v2/data-model.md) | Tablas, diagrama entidad–relación y estados de un registro |
| [`contracts/api.md`](specs/001-guia-tramites-v2/contracts/api.md) | Contrato de los 29 endpoints |
| [`tasks.md`](specs/001-guia-tramites-v2/tasks.md) | Tareas por historia |
| [`quickstart.md`](specs/001-guia-tramites-v2/quickstart.md) | **Desarrollo local y despliegue en cPanel paso a paso** |
| [`checklists/requirements.md`](specs/001-guia-tramites-v2/checklists/requirements.md) | Trazabilidad: requisito → código → prueba |

Para una nueva funcionalidad con Spec Kit: `/speckit.specify` → `/speckit.clarify` → `/speckit.plan` → `/speckit.tasks` → `/speckit.implement`, usando esta constitución.

## Usuarios de prueba

| Rol | DNI | Contraseña |
| --- | --- | --- |
| Administrador | `10000001` | `Admin2026` |
| Estudiante | `70000001` | `Estudiante2026` |

Desactívalos desde el panel antes de abrir el sistema al público.

## Estructura

```text
guia-tramites/
├── .specify/memory/constitution.md
├── specs/001-guia-tramites-v2/      especificaciones SDD
├── data/                            JSON originales (fuente del script SQL)
├── database/
│   ├── guia_tramites.sql            ← importar en phpMyAdmin
│   └── generar-sql.php              regenera el script desde data/
├── backend/                         ← se sube a public_html/api/
│   ├── .htaccess  public/index.php  routes.php
│   ├── app/{Core,Models,Views,Controllers}
│   ├── config/config.example.php    ← copiar a config.php con los datos de cPanel
│   └── tests/run.php
└── frontend/                        ← npm run build y subir dist/ a public_html/
    └── src/{models,services,controllers,views,styles}
```

## Pruebas incluidas

- `backend/tests/run.php`: 41 pruebas de integración de la API (login, permisos, aislamiento entre estudiantes, CRUD, auditoría).
- `frontend/src/models/modelos.test.js`: 15 pruebas de la lógica de la guía (buscador, costos, días hábiles, FUT).
