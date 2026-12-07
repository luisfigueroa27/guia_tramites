# Investigación y decisiones: Guía de Trámites v2

Cada decisión responde a una incógnita del plan. Formato: Decisión · Justificación · Alternativas evaluadas.

## D1. Lenguaje del backend

- **Decisión**: PHP 8.1+ sin framework.
- **Justificación**: la base de datos de producción está en cPanel (MySQL con phpMyAdmin, ver capturas del 2026-12-03). El hosting compartido ejecuta PHP de forma nativa y no admite procesos permanentes, por lo que un binario Go o un servidor Node no correría sin un VPS. Sin framework ni Composer, el despliegue es "subir la carpeta".
- **Alternativas**: Go (plan anterior; requiere VPS con acceso root), Node.js + Express (solo si cPanel tiene "Setup Node.js App"), Laravel (requiere Composer y más configuración en hosting compartido).

## D2. Motor de base de datos

- **Decisión**: MySQL / MariaDB con `utf8mb4_unicode_ci`.
- **Justificación**: es lo que ofrece el cPanel del instituto. Las bases existentes usan `latin1_swedish_ci`; la nueva debe usar `utf8mb4` para tildes, "ñ" y símbolos como "–" del TUPA.
- **Alternativas**: PostgreSQL (no disponible en ese cPanel).

## D3. Dónde guardar el token de sesión

- **Decisión**: JWT en cookie `HttpOnly; Secure; SameSite=Strict; Path=/`, con `jti` registrado en la tabla `sesiones`, más la cabecera obligatoria `X-Requested-With` en peticiones que modifican datos.
- **Justificación**: un script inyectado no puede leer una cookie `HttpOnly`; `SameSite=Strict` y la cabecera personalizada bloquean CSRF; la tabla `sesiones` permite cerrar sesión de verdad y revocar las sesiones de un usuario desactivado. Frontend y API comparten dominio, así que no hace falta CORS.
- **Alternativas**: token en `localStorage` (expuesto a XSS); sesiones PHP nativas (funcionan, pero la consigna del proyecto pide JWT y así la API queda sin estado salvo la revocación).

## D4. Conservar el diseño con Tailwind

- **Decisión**: importar `estilos.css` original sin cambios y configurar Tailwind con `corePlugins.preflight = false`. Los colores y fuentes de Tailwind apuntan a las variables CSS existentes (`--navy`, `--ink`, `--surface`…).
- **Justificación**: el *reset* de Tailwind cambia márgenes, botones y listas, y alteraría la guía. Con las variables compartidas, las pantallas nuevas heredan los colores y el modo oscuro.
- **Alternativas**: reescribir toda la hoja con clases de Tailwind (alto riesgo de diferencias visuales, contradice el principio II).

## D5. Portar `app.js` a React

- **Decisión**: separar las funciones puras de `app.js` en `src/models` casi sin cambios (buscador, `routeCost`, `stepsFor`, `addBusinessDays`, validación del FUT) y reproducir el HTML generado por cada `render*()` como componentes con las mismas clases.
- **Justificación**: garantiza el mismo comportamiento del buscador y los mismos cálculos, y permite probarlos con Vitest.

## D6. Datos de configuración

- **Decisión**: tablas normalizadas para lo que el panel edita (trámites, requisitos, categorías, usuarios, registros) y una tabla `configuracion (clave, valor JSON)` para perfiles, programas, semestres, rutas, glosario, buscador y metadatos.
- **Justificación**: ver "Seguimiento de complejidad" en el plan.

## D7. Proceso MPA y trámites "solo MPA"

- **Decisión**: tabla `mpa_procesos` con requisitos y pasos (JSON) y tabla puente `mpa_proceso_tramite`. Los dos procesos que solo existen en el MPA (`M16.1`, `M16.2`) se cargan como trámites con `solo_mpa = 1`.
- **Justificación**: un proceso del MPA puede corresponder a varios códigos TUPA (53 vínculos en total) y la versión 1 ya los trata así.

## D8. Estados de un registro, alineados al MPA

El MPA describe para casi todos los procesos la misma secuencia: el usuario **paga en Caja** → **Mesa de partes recibe el expediente** → la unidad competente **evalúa** → se **emite y entrega** el documento. Los estados reflejan esa secuencia:

| Estado | Paso del MPA |
| --- | --- |
| `por_iniciar` | El usuario consulta el trámite |
| `requisitos_listos` | Reúne los requisitos del cuadro del MPA |
| `pagado` | Caja cobra el derecho de trámite (recibo) |
| `presentado` | Mesa de partes recibe el expediente (número de expediente) |
| `en_evaluacion` | Secretaría o unidad competente evalúa |
| `observado` | Falta o hay que corregir algo |
| `finalizado` | Se emite / entrega el documento o resolución |
| `cancelado` | El usuario desiste |

## D9. Recuperación de contraseña

- **Decisión**: la restablece el administrador (contraseña temporal + cambio obligatorio al ingresar).
- **Justificación**: no hay SMTP confirmado en el hosting; el estudiante ya acude a la oficina para sus trámites.
