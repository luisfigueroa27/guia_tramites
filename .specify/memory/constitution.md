# Constitución del proyecto: Guía de Trámites IESP Manuel Antonio Hierro Pozo

**Versión**: 1.0.0 · **Ratificada**: 2026-12-03 · **Última enmienda**: 2026-12-03

Este documento fija los principios que gobiernan todas las especificaciones, planes y tareas del proyecto.
Cualquier plan (`plan.md`) debe pasar la sección "Verificación de la constitución" antes de implementarse.
Si una decisión técnica contradice un principio, se corrige la decisión o se enmienda esta constitución con su justificación.

---

## Principios

### I. La especificación manda (Spec-Driven Development)

- Todo cambio funcional nace en `specs/<NNN-nombre>/spec.md` (qué y por qué), sigue en `plan.md` (cómo) y en `tasks.md` (pasos), y recién entonces se programa.
- Cada requisito funcional tiene un identificador (`RF-xx`) y cada historia de usuario sus criterios de aceptación en formato *Dado / Cuando / Entonces*. Las pruebas y las tareas citan esos identificadores.
- El código no agrega comportamientos que la especificación no describe. Si hace falta uno nuevo, primero se actualiza la especificación.

### II. La guía pública no cambia para el ciudadano

- La interfaz pública (buscador, perfiles, catálogo, rutas frecuentes, glosario, fichas, "Mi lista" y FUT en línea) conserva **el mismo diseño, textos y comportamiento** que la versión HTML/CSS/JS original.
- La hoja de estilos original (`estilos.css`) se reutiliza sin modificaciones de diseño. Tailwind se usa solo en las pantallas nuevas (login, Mis trámites, panel de administración) y con su *reset* (`preflight`) desactivado para no alterar la guía.
- La guía pública funciona **sin iniciar sesión**. La cuenta solo agrega la posibilidad de guardar.

### III. Arquitectura Modelo–Vista–Controlador

- **Backend (PHP)**: *Modelos* = acceso a datos con PDO y reglas de negocio; *Controladores* = reciben la petición HTTP, validan y coordinan; *Vistas* = transforman los datos en la respuesta JSON pública. Ninguna consulta SQL fuera de los modelos.
- **Frontend (React)**: *Modelos* = lógica pura y servicios de la API (`src/models`, `src/services`); *Controladores* = contextos y hooks que guardan el estado y las acciones (`src/controllers`); *Vistas* = componentes que solo pintan (`src/views`).
- Las dependencias van en una sola dirección: Vista → Controlador → Modelo.

### IV. Seguridad y datos personales primero

- Contraseñas con `password_hash` (bcrypt). Nunca se guardan ni se registran en texto plano.
- Sesión con JWT firmado (HS256) en una cookie `HttpOnly`, `Secure` y `SameSite=Strict`, con identificador de sesión revocable en la base de datos.
- Autorización en el servidor en cada endpoint: rol (`estudiante` / `administrador`) y propiedad (un estudiante solo ve y modifica sus propios registros).
- Consultas parametrizadas siempre; validación de toda entrada en el controlador.
- Credenciales de la base de datos y la clave JWT fuera del repositorio (`config/config.php`, ignorado por git).
- Tratamiento de datos conforme a la Ley N.° 29733 (Protección de Datos Personales, Perú): solo se piden los datos que el FUT necesita.

### V. Cada cambio administrativo deja rastro

- Crear, editar o eliminar trámites y usuarios, y cambiar el estado de un registro, genera una fila en `auditoria` con quién, qué, cuándo y desde qué IP.

### VI. Simplicidad compatible con cPanel

- El sistema corre en hosting compartido con cPanel: **PHP 8.1+ y MySQL 5.7+ / MariaDB 10.4+**, sin procesos permanentes ni dependencias de Composer en producción.
- Un frontend estático (build de Vite), una API PHP y una base de datos. No se agregan servicios sin una justificación escrita en `research.md`.

### VII. Fuente de verdad documental

- Los costos oficiales son los del **TUPA 2026**. Los requisitos detallados, plazos y el recorrido interno provienen del **Manual de Procesos Académicos (MPA) 2025–2031**. Cuando difieren, se muestra el monto del TUPA y se avisa la diferencia, como en la versión original.

### VIII. Calidad verificable

- Pruebas automáticas de la API (autenticación, permisos, CRUD y registros) y de la lógica pura del frontend (buscador, costos de rutas, días hábiles).
- Esquema de base de datos versionado en `database/`; el script de datos iniciales se genera desde los JSON originales, no a mano.
- Interfaz en español, utilizable desde 360 px de ancho y con navegación por teclado.

---

## Restricciones tecnológicas

| Capa | Tecnología obligatoria |
| --- | --- |
| Frontend | React 18 + Vite + Tailwind CSS 3 (preflight desactivado) |
| Backend | PHP 8.1+ sin framework, PDO MySQL |
| Base de datos | MySQL / MariaDB en cPanel, `utf8mb4`, motor InnoDB |
| Autenticación | Usuario = DNI (8 dígitos) + contraseña; JWT HS256 |

## Gobierno

- Las enmiendas se registran al inicio de este archivo con nueva versión (MAJOR: se elimina o redefine un principio; MINOR: se agrega uno; PATCH: aclaraciones).
- Toda revisión de código verifica el cumplimiento de los principios II, III y IV.
