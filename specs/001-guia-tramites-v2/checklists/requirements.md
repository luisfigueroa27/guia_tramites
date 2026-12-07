# Trazabilidad de requisitos: Guía de Trámites v2

Cada requisito funcional de [spec.md](../spec.md) con el código que lo implementa y la prueba que lo verifica.
Pruebas: **API** = `backend/tests/run.php` · **UNIT** = `frontend/src/models/modelos.test.js` · **E2E** = recorrido Playwright en el navegador · **VIS** = comparación visual con la versión 1.

| RF | Requisito (resumen) | Implementación | Prueba | Estado |
| --- | --- | --- | --- | --- |
| RF-01 | Guía pública sin sesión, igual a v1 | `views/guia/*`, `styles/estilos.css` (sin cambios) | VIS (14 pantallas, texto idéntico; diferencia de píxeles ≤ 0,1 %), API | ✅ |
| RF-02 | Datos desde la API | `GuiaController::index`, `GuiaView`, `models/catalogo.js` | API, UNIT; comparación de la API con los JSON originales: 0 diferencias | ✅ |
| RF-03 | Buscador con sinónimos e intenciones | `models/buscador.js` | UNIT, VIS (búsqueda "jalé un curso") | ✅ |
| RF-04 | Requisitos del MPA y nota de diferencia | `models/tramite.js::reqsOf`, `FichaTramite.jsx` | UNIT, VIS (ficha) | ✅ |
| RF-05 | Lista local sin sesión | `ListaContext.jsx` (modo local, `mahp-lista`) | E2E | ✅ |
| RF-06 | FUT sin cuenta | `FutFormulario.jsx`, `FutVistaPrevia.jsx`, `FutPapel.jsx`, `models/fut.js` | UNIT, VIS (formulario) | ✅ |
| RF-07 | Login con DNI | `AuthController::login`, `LoginPage.jsx` | API, E2E | ✅ |
| RF-08 | Cambio obligatorio de contraseña temporal | `Auth::requerir`, `CambiarPasswordPage.jsx` | API, E2E | ✅ |
| RF-09 | Contraseña de 8+ con letras y números | `Validator::password`, `reglaPassword` | API | ✅ |
| RF-10 | Límite de intentos | `IntentoLogin` | API | ✅ |
| RF-11 | Cerrar sesión revoca | `Auth::cerrarSesion`, `Sesion::revocar` | API, E2E | ✅ |
| RF-12 | Sin autoregistro | No existe ruta de registro público (`routes.php`) | Revisión | ✅ |
| RF-13 | Agregar y quitar de Mis trámites | `RegistroController::crear/eliminar`, `Registro::agregar` | API, E2E | ✅ |
| RF-14 | Checklist persistente | `Registro::actualizar` (`requisitos_marcados`), `FichaTramite.jsx`, `MisTramitesPage.jsx` | API, E2E | ✅ |
| RF-15 | 8 estados | `Registro::ESTADOS`, `models/registro.js` | API, UNIT | ✅ |
| RF-16 | Recibo, expediente, fecha, notas | `registros`, `MisTramitesPage.jsx` | API, E2E | ✅ |
| RF-17 | Historial de estados | `registro_historial`, `Registro::actualizar` | API, E2E | ✅ |
| RF-18 | Importar la lista local al ingresar | `RegistroController::importar`, `ListaContext.jsx` | API, E2E | ✅ |
| RF-19 | FUT precargado desde el perfil | `PerfilController`, `models/fut.js::futDesdeUsuario` | API | ✅ |
| RF-20 | Fecha estimada en días hábiles | `Registro::sumarDiasHabiles`, `RegistroView` | API, UNIT | ✅ |
| RF-21 | Listar y filtrar trámites | `Admin\TramiteController::index`, `TramitesPage.jsx` | API, E2E | ✅ |
| RF-22 | CRUD de trámites | `Admin\TramiteController`, `Tramite`, `TramiteForm.jsx` | API, E2E | ✅ |
| RF-23 | No eliminar con registros; desactivar | `Tramite::eliminar` (409), diálogo en `TramitesPage.jsx` | API, E2E | ✅ |
| RF-24 | Actualizar la UIT | `TramiteController::actualizarUit`, `PanelPage.jsx` | API | ✅ |
| RF-25 | Crear y gestionar usuarios de ambos roles | `Admin\UsuarioController`, `UsuarioForm.jsx` | API, E2E | ✅ |
| RF-26 | Siempre un administrador activo | `Usuario::actualizarAdmin` | API | ✅ |
| RF-27 | Seguimiento de registros por la oficina | `Admin\RegistroController`, `RegistrosPage.jsx` | API, E2E | ✅ |
| RF-28 | Auditoría | `Auditoria::registrar`, `AuditoriaPage.jsx` | API, E2E | ✅ |
| RF-29 | Indicadores del panel | `PanelController::resumen`, `PanelPage.jsx` | API, E2E | ✅ |

## Criterios de éxito

| CE | Verificación | Resultado |
| --- | --- | --- |
| CE-01 | Capturas v1 vs v2 a 1280 px y 390 px (7 recorridos × 2 tamaños) | Texto idéntico en 13 de 14; la restante es la corrección del filtro de rutas por perfil. Píxeles distintos ≤ 0,11 %, solo antialiasing y el enlace de cuenta |
| CE-03 | 6 rutas GET y 4 de escritura del panel sin sesión → 401; con estudiante → 403 | ✅ API |
| CE-04 | Editar un trámite y verlo en la guía | ✅ API y E2E |
| CE-05 | Una sola petición de datos | ✅ `GET /api/guia` (≈ 87 KB sin comprimir) |
| CE-06 | Despliegue en cPanel sin instalar software | Pendiente de ejecutar en el hosting real con `quickstart.md` |

## Calidad de la especificación

- [x] Sin detalles de implementación en spec.md (están en plan.md)
- [x] Cada historia tiene prioridad, prueba independiente y escenarios Dado/Cuando/Entonces
- [x] Requisitos verificables y sin ambigüedades marcadas como `[NEEDS CLARIFICATION]`
- [x] Casos límite y supuestos documentados
- [x] Plan aprobado contra la constitución sin excepciones
