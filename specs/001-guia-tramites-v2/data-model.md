# Modelo de datos: Guía de Trámites v2

Motor: MySQL 5.7+ / MariaDB 10.4+ · `utf8mb4_unicode_ci` · InnoDB. Definición completa: [`database/guia_tramites.sql`](../../database/guia_tramites.sql) (generado por `database/generar-sql.php`).

## Diagrama entidad–relación

```mermaid
erDiagram
  USUARIOS ||--o{ REGISTROS : "sigue"
  USUARIOS ||--o{ SESIONES : "abre"
  USUARIOS ||--o{ AUDITORIA : "realiza"
  USUARIOS |o--o{ USUARIOS : "creado_por"
  CATEGORIAS ||--o{ TRAMITES : "agrupa"
  TRAMITES ||--o{ TRAMITE_REQUISITOS : "pide"
  TRAMITES ||--o{ REGISTROS : "es seguido en"
  TRAMITES ||--o{ MPA_PROCESO_TRAMITE : ""
  MPA_PROCESOS ||--o{ MPA_PROCESO_TRAMITE : "describe"
  REGISTROS ||--o{ REGISTRO_HISTORIAL : "cambia"
```

## Tablas

| Tabla | Propósito | Campos clave | Reglas |
| --- | --- | --- | --- |
| `usuarios` | Cuentas | `dni` (único, 8 dígitos), `rol` (`estudiante` / `administrador`), `password_hash` (bcrypt), `debe_cambiar_password`, `activo`; datos del FUT: `condicion`, `programa`, `semestre`, `codigo_estudiante`, `celular`, `email`, `domicilio`, `distrito` | Debe existir al menos un administrador activo (RF-26) |
| `categorias` | Agrupa trámites | `id` (clave textual), `nombre`, `perfiles` (JSON) | — |
| `tramites` | Catálogo | `codigo` (único, inmutable), `nombre`, `categoria_id`, `porcentaje_uit`, `costo` **o** `costo_texto`, `plazo_dias`, `inicio`, `resuelve`, `solo_mpa`, `activo`, `orden` | Exactamente uno de `costo` / `costo_texto` tiene valor. No se elimina si tiene registros (FK `RESTRICT`, RF-23) |
| `tramite_requisitos` | Requisitos TUPA en orden | `tramite_id`, `orden`, `descripcion` | Se reemplazan completos al editar el trámite |
| `mpa_procesos` | Procesos del MPA | `id`, `nombre`, `pagina`, `descripcion`, `nota`, `requisitos` (JSON), `pasos` (JSON `[[responsable, acción]]`) | Solo lectura desde la aplicación |
| `mpa_proceso_tramite` | Vínculo MPA ↔ TUPA | `proceso_id`, `tramite_codigo` | Un proceso puede cubrir varios códigos |
| `configuracion` | Datos de la guía | `clave`, `valor` (JSON) | Claves: `uit`, `fuente`, `perfiles`, `programas`, `semestres`, `rutas`, `glosario`, `buscador`, `mpa` |
| `sesiones` | Sesiones JWT | `id` = `jti`, `usuario_id`, `expira_en`, `revocada` | Se revocan al cerrar sesión o desactivar la cuenta |
| `intentos_login` | Límite de intentos | `dni`, `ip`, `exitoso`, `creado_en` | 5 fallos por DNI o por IP en 15 min → 429 (RF-10) |
| `registros` | Mis trámites | `usuario_id`, `tramite_id`, `estado`, `requisitos_marcados` (JSON con los textos marcados), `nro_recibo`, `nro_expediente`, `fecha_presentacion`, `notas`, `observacion` | Único por (`usuario_id`, `tramite_id`) (RF-13) |
| `registro_historial` | Cambios de estado | `registro_id`, `estado_anterior`, `estado_nuevo`, `comentario`, `usuario_id` | Se escribe en cada cambio de estado (RF-17) |
| `auditoria` | Rastro | `usuario_id`, `accion`, `entidad`, `entidad_id`, `detalle` (JSON), `ip` | Sin borrado desde la aplicación (RF-28) |

## Estados de un registro

```mermaid
stateDiagram-v2
  [*] --> por_iniciar : agrega a Mis trámites
  por_iniciar --> requisitos_listos : marca todos los requisitos
  requisitos_listos --> pagado : paga en Caja (nro. de recibo)
  por_iniciar --> pagado
  pagado --> presentado : entrega en Mesa de partes (nro. de expediente)
  requisitos_listos --> presentado : trámite gratuito
  presentado --> en_evaluacion : la unidad evalúa
  en_evaluacion --> observado : falta o hay que corregir algo
  observado --> presentado : el estudiante subsana
  en_evaluacion --> finalizado : se emite y entrega
  presentado --> finalizado
  por_iniciar --> cancelado
  requisitos_listos --> cancelado
  pagado --> cancelado
  finalizado --> [*]
  cancelado --> [*]
```

La aplicación sugiere este orden, pero no lo bloquea: el estudiante o el administrador pueden corregir un estado mal marcado. Cada cambio queda en `registro_historial`.

## Reglas de validación (aplicadas en los controladores)

| Campo | Regla |
| --- | --- |
| `dni` | `^\d{8}$` |
| `password` | 8 a 72 caracteres, al menos una letra y un número |
| `codigo` (trámite) | `^[A-Za-z0-9.\-]{1,20}$`, único |
| `nombre` (trámite) | 3 a 255 caracteres |
| `categoria` | debe existir en `categorias` |
| `costo` | número ≥ 0 con 2 decimales **o** texto de 2 a 120 caracteres |
| `porcentajeUit` | número entre 0 y 1000 |
| `plazoDias` | entero entre 1 y 365 |
| `requisitos` | lista de 0 a 40 textos no vacíos de hasta 500 caracteres |
| `celular` | `^9\d{8}$` (si se envía) |
| `email` | formato de correo (si se envía) |
| `estado` (registro) | uno de los 8 valores del ENUM |
| `nroRecibo`, `nroExpediente` | hasta 40 caracteres |
| `fechaPresentacion` | `AAAA-MM-DD`, no posterior a hoy |
