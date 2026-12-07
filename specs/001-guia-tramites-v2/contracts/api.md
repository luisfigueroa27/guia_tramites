# Contrato de la API REST

Base: `/api` · Formato: JSON UTF-8 · Autenticación: cookie `guia_token` (JWT HS256, `HttpOnly`, `Secure`, `SameSite=Strict`).
Toda petición `POST`, `PUT`, `PATCH` o `DELETE` debe incluir `X-Requested-With: XMLHttpRequest`; si falta → `403`.

## Errores

```json
{ "error": "Mensaje para mostrar al usuario", "campos": { "dni": "El DNI debe tener 8 dígitos" } }
```

| Código | Cuándo |
| --- | --- |
| 400 | JSON mal formado |
| 401 | Sin sesión, sesión vencida o revocada |
| 403 | Rol insuficiente, falta la cabecera anti-CSRF o debe cambiar la contraseña |
| 404 | No existe **o no le pertenece** al usuario |
| 409 | Conflicto: código o DNI duplicado, trámite con registros, último administrador |
| 422 | Validación fallida (incluye `campos`) |
| 429 | Demasiados intentos de inicio de sesión |

## Objetos

**Trámite (público)** — misma forma que `tramites.json` de la versión 1, más `id`:
```json
{ "id": 40, "codigo": "5.4", "nombre": "Constancia de Estudios", "requisitos": ["FUT", "Recibo"],
  "porcentajeUIT": 0.182, "costo": 10, "plazoDias": 30, "inicio": "Mesa de partes",
  "resuelve": "Secretaría Académica", "categoria": "documentos", "soloMpa": false }
```
`costo` es número o texto ("Según MINEDU").

**Usuario**
```json
{ "id": 2, "dni": "70000001", "nombres": "Estudiante", "apellidos": "De Prueba", "rol": "estudiante",
  "email": "…", "celular": "900000002", "condicion": "Estudiante", "programa": "…", "semestre": "III",
  "codigoEstudiante": "E2026-001", "domicilio": "…", "distrito": "…",
  "debeCambiarPassword": false, "activo": true, "ultimoAcceso": "2026-12-03 10:00:00" }
```

**Registro**
```json
{ "id": 1, "estado": "pagado", "requisitosMarcados": ["FUT"], "nroRecibo": "001-000123",
  "nroExpediente": null, "fechaPresentacion": null, "fechaEstimada": null, "notas": null, "observacion": null,
  "creadoEn": "…", "actualizadoEn": "…",
  "tramite": { "id": 40, "codigo": "5.4", "nombre": "Constancia de Estudios", "costo": 10, "plazoDias": 30,
               "inicio": "Mesa de partes", "resuelve": "Secretaría Académica", "activo": true },
  "historial": [ { "estadoAnterior": "por_iniciar", "estadoNuevo": "pagado", "comentario": null,
                   "autor": "Estudiante De Prueba", "creadoEn": "…" } ] }
```
`historial` solo en el detalle. En el listado de administración se agrega `usuario: {id, dni, nombres, apellidos}`.

## Endpoints

### Públicos

| Método | Ruta | Respuesta | RF |
| --- | --- | --- | --- |
| GET | `/salud` | `{ ok: true, db: true }` | — |
| GET | `/guia` | `{ uit, fuente, categorias: {clave: {nombre, perfiles}}, perfiles, programas, semestres, tramites: [Trámite activo], mpa: {fuente, nota, modalidadPago, procesos: [{id, nombre, pagina, tupa: [códigos], descripcion, requisitos, costo, plazoDias, pasos, nota}]}, rutas, glosario, buscador }` | RF-01, RF-02 |

### Autenticación

| Método | Ruta | Cuerpo | Respuesta | RF |
| --- | --- | --- | --- | --- |
| POST | `/auth/login` | `{ dni, password }` | `200 { usuario }` + cookie · `401` · `422` · `429` | RF-07, RF-10 |
| POST | `/auth/logout` | — | `204` y borra la cookie | RF-11 |
| GET | `/auth/yo` | — | `200 { usuario }` · `401` | — |
| POST | `/auth/cambiar-password` | `{ actual, nueva }` | `200 { usuario }` · `422` | RF-08, RF-09 |

### Perfil (cualquier usuario con sesión)

| Método | Ruta | Cuerpo | Respuesta | RF |
| --- | --- | --- | --- | --- |
| PUT | `/perfil` | `{ email?, celular?, condicion?, programa?, semestre?, codigoEstudiante?, domicilio?, distrito? }` | `200 { usuario }` | RF-19 |

### Mis trámites (cualquier usuario con sesión; solo los propios)

| Método | Ruta | Cuerpo | Respuesta | RF |
| --- | --- | --- | --- | --- |
| GET | `/registros` | — | `200 [Registro]` | RF-13 |
| POST | `/registros` | `{ tramite: "5.4" }` | `201 Registro` (o `200` si ya existía) | RF-13 |
| POST | `/registros/importar` | `{ tramites: ["5.4", "2.7"] }` | `200 [Registro]` | RF-18 |
| GET | `/registros/{id}` | — | `200 Registro` con `historial` · `404` | RF-17 |
| PATCH | `/registros/{id}` | `{ estado?, requisitosMarcados?, nroRecibo?, nroExpediente?, fechaPresentacion?, notas? }` | `200 Registro` | RF-14, RF-15, RF-16 |
| DELETE | `/registros/{id}` | — | `204` | RF-13 |

### Administración (rol `administrador`)

| Método | Ruta | Cuerpo / consulta | Respuesta | RF |
| --- | --- | --- | --- | --- |
| GET | `/admin/resumen` | — | `{ tramitesActivos, tramitesInactivos, estudiantes, administradores, registrosPorEstado: {estado: n}, uit }` | RF-29 |
| GET | `/admin/tramites` | `?q=&categoria=&activo=1\|0&pagina=1&porPagina=20` | `{ datos: [Trámite + activo, registros], total, pagina, porPagina }` | RF-21 |
| GET | `/admin/tramites/{id}` | — | `Trámite` con `activo`, `registros`, `mpa: [{id, nombre, pagina}]` | RF-22 |
| POST | `/admin/tramites` | `{ codigo, nombre, categoria, requisitos, porcentajeUIT, costo, plazoDias, inicio, resuelve, activo, soloMpa }` | `201 Trámite` · `409` · `422` | RF-22 |
| PUT | `/admin/tramites/{id}` | igual que POST, sin `codigo` | `200 Trámite` | RF-22 |
| DELETE | `/admin/tramites/{id}` | — | `204` · `409 { error, registros }` | RF-23 |
| PUT | `/admin/configuracion/uit` | `{ uit }` | `200 { uit }` | RF-24 |
| GET | `/admin/usuarios` | `?q=&rol=&activo=&pagina=&porPagina=` | `{ datos: [Usuario], total, pagina, porPagina }` | RF-25 |
| POST | `/admin/usuarios` | `{ dni, nombres, apellidos, rol, password, email?, celular?, condicion?, programa?, semestre?, codigoEstudiante? }` | `201 Usuario` · `409` · `422` | RF-25 |
| GET | `/admin/usuarios/{id}` | — | `200 Usuario` | RF-25 |
| PUT | `/admin/usuarios/{id}` | `{ nombres, apellidos, rol, activo, email?, celular?, … }` | `200 Usuario` · `409` (último administrador) | RF-25, RF-26 |
| POST | `/admin/usuarios/{id}/restablecer-password` | `{ password }` | `200 Usuario` (queda con `debeCambiarPassword: true`) | RF-25 |
| GET | `/admin/registros` | `?q=&estado=&tramite=&pagina=&porPagina=` | `{ datos: [Registro + usuario], total, pagina, porPagina }` | RF-27 |
| GET | `/admin/registros/{id}` | — | `Registro` con `usuario` e `historial` | RF-27 |
| PATCH | `/admin/registros/{id}` | `{ estado, observacion }` | `200 Registro` | RF-27 |
| GET | `/admin/auditoria` | `?pagina=&porPagina=` | `{ datos: [{id, usuario, accion, entidad, entidadId, detalle, ip, creadoEn}], total, … }` | RF-28 |

Mientras `debeCambiarPassword` sea `true`, todo endpoint protegido salvo `/auth/yo`, `/auth/logout` y `/auth/cambiar-password` responde `403 { error, codigo: "DEBE_CAMBIAR_PASSWORD" }`.
