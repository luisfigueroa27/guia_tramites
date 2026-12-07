# Especificación de la funcionalidad: Guía de Trámites v2 (React + MVC, cuentas y panel de administración)

**Rama**: `001-guia-tramites-v2` · **Creada**: 2026-12-03 · **Estado**: Implementada (ver tasks.md y checklists/requirements.md)
**Entrada del usuario**: "El proyecto está hecho con HTML, CSS y JS. Quiero que esté construido con una arquitectura Modelo–Vista–Controlador, todo con React + Vite y Tailwind. La parte visual tiene que quedar tal como está. Agregar un panel de administración con CRUD completo de los trámites, guardar los registros o checklist de los usuarios, login para los estudiantes con su DNI y una contraseña, base de datos MySQL de cPanel con un script SQL que cree un estudiante y un administrador de prueba, y que el administrador pueda crear usuarios administradores o estudiantes. Guiarse por el Manual de Procesos Académicos (MPA)."

**Documentos de referencia**: TUPA 2026 del instituto (`data/tramites.json`), Manual de Procesos Académicos 2025–2031 (`data/mpa.json`, transcrito del PDF), versión 1 de la guía (HTML/CSS/JS).

---

## Escenarios de usuario y pruebas *(obligatorio)*

Las historias están ordenadas por prioridad. Cada una se puede desarrollar, probar y mostrar por separado.

### Historia 1 — Consultar la guía pública como siempre (Prioridad: P1)

Un postulante, estudiante, egresado o persona del público entra a la guía, escribe su situación con sus palabras ("jalé un curso"), filtra por perfil y categoría, abre la ficha de un trámite, revisa una ruta frecuente, arma su lista, llena el FUT e imprime. Todo funciona igual que en la versión 1, sin crear cuenta.

**Por qué esta prioridad**: es lo que hoy usa el público; la migración a React no puede romperlo.

**Prueba independiente**: con la base cargada, abrir la guía sin iniciar sesión y repetir los recorridos de la versión 1; las capturas de pantalla deben coincidir con las de la versión 1.

**Escenarios de aceptación**:

1. **Dado** un visitante sin sesión, **cuando** abre la página de inicio, **entonces** ve la barra de navegación, el encabezado, el buscador, los perfiles, el catálogo paginado (5 por página en escritorio, 3 en celular), las rutas frecuentes, el glosario y la sección "Si tienes que ir en persona" con el mismo diseño que la versión 1.
2. **Dado** un visitante, **cuando** escribe "jalé un curso", **entonces** el sistema muestra la tarjeta "Entendimos que…" con la intención detectada y los trámites recomendados, y resalta las palabras buscadas.
3. **Dado** un visitante, **cuando** abre la ficha de "Constancia de Estudios", **entonces** ve costo, plazo, dónde empieza, quién resuelve, la lista de requisitos marcable, el paso a paso, el recorrido interno según el MPA y el botón "Llenar FUT en línea" si el trámite pide FUT.
4. **Dado** un visitante, **cuando** agrega trámites a su lista, **entonces** aparece la barra inferior con el total y la lista se conserva en ese navegador.
5. **Dado** un visitante, **cuando** llena el FUT con datos válidos y pulsa "Imprimir o guardar PDF", **entonces** se imprime solo el formato del FUT.
6. **Dado** un enlace directo `…/#ruta-dejar-estudiar` o `…/#constancia-de-estudios`, **cuando** se abre, **entonces** se abre esa ruta o esa ficha.

---

### Historia 2 — Iniciar sesión con DNI (Prioridad: P1)

Un estudiante o administrador ingresa con su número de DNI y su contraseña. La primera vez debe cambiar la contraseña temporal que le dio la oficina.

**Por qué esta prioridad**: sin sesión no se pueden guardar registros ni administrar.

**Prueba independiente**: con los usuarios de prueba del script SQL, iniciar y cerrar sesión con cada rol.

**Escenarios de aceptación**:

1. **Dado** un estudiante activo, **cuando** ingresa DNI `70000001` y su contraseña correcta, **entonces** entra y ve su nombre en la barra de navegación y el enlace "Mis trámites".
2. **Dado** un usuario con contraseña temporal, **cuando** inicia sesión, **entonces** el sistema le pide cambiarla antes de continuar.
3. **Dado** un DNI con menos de 8 dígitos, **cuando** intenta ingresar, **entonces** ve "El DNI debe tener 8 dígitos" sin llamar al servidor.
4. **Dado** cinco intentos fallidos para un mismo DNI en 15 minutos, **cuando** intenta un sexto, **entonces** el sistema lo bloquea temporalmente con un mensaje claro (429).
5. **Dado** un usuario desactivado por el administrador, **cuando** intenta ingresar, **entonces** se le niega el acceso.
6. **Dado** un usuario con sesión, **cuando** pulsa "Cerrar sesión", **entonces** su sesión queda revocada en el servidor.

---

### Historia 3 — Guardar mis trámites y mi checklist (Prioridad: P2)

Un estudiante con sesión agrega trámites a "Mis trámites", marca los requisitos que ya tiene, y registra el avance de cada trámite según el flujo del MPA: reúne requisitos → paga en Caja → presenta en Mesa de partes (número de expediente) → la unidad evalúa → recibe la respuesta. Al volver desde otro dispositivo encuentra todo como lo dejó.

**Por qué esta prioridad**: es el valor principal que agrega la cuenta.

**Prueba independiente**: iniciar sesión con el estudiante de prueba, agregar un trámite, marcar requisitos, cambiar el estado, cerrar sesión, entrar desde otro navegador y comprobar que todo se mantiene.

**Escenarios de aceptación**:

1. **Dado** un estudiante con sesión, **cuando** pulsa "Agregar a mi lista" en una ficha, **entonces** se crea un registro con estado "Por iniciar" guardado en el servidor.
2. **Dado** un trámite en su lista, **cuando** marca un requisito en la ficha o en "Mis trámites", **entonces** la marca se guarda y la barra de progreso se actualiza.
3. **Dado** un registro, **cuando** cambia el estado a "Pagado" e ingresa el número de recibo, o a "Presentado" e ingresa el número de expediente y la fecha, **entonces** se guardan y quedan en el historial del registro.
4. **Dado** un visitante que armó una lista sin sesión, **cuando** inicia sesión, **entonces** esos trámites se agregan a su cuenta sin duplicarse.
5. **Dado** un estudiante, **cuando** abre "Mis trámites", **entonces** ve cada registro con su estado, avance del checklist, costo, plazo, fecha estimada y observaciones de la oficina.
6. **Dado** un estudiante con sesión, **cuando** abre el FUT, **entonces** sus datos personales aparecen precargados y puede guardarlos en su perfil.
7. **Dado** el estudiante A, **cuando** intenta leer o modificar un registro del estudiante B (por ejemplo, cambiando el identificador en la petición), **entonces** el servidor responde 404.

---

### Historia 4 — Administrar el catálogo de trámites (Prioridad: P2)

Un administrador crea, consulta, edita y elimina trámites (código TUPA, nombre, categoría, requisitos, % UIT, costo, plazo, dónde empieza y quién resuelve), y actualiza el valor de la UIT. Los cambios se ven de inmediato en la guía pública.

**Por qué esta prioridad**: reemplaza la edición manual de `tramites.json`, que hoy puede romper la página con un error de sintaxis.

**Prueba independiente**: con el administrador de prueba, crear un trámite, verlo en la guía pública, editarlo, desactivarlo y eliminarlo.

**Escenarios de aceptación**:

1. **Dado** un administrador, **cuando** abre "Trámites", **entonces** ve la tabla con búsqueda por código o nombre, filtro por categoría y estado (activo/inactivo), y paginación.
2. **Dado** un administrador, **cuando** crea un trámite con código único y datos válidos, **entonces** se guarda y aparece en la guía pública.
3. **Dado** un código que ya existe, **cuando** intenta crear otro con el mismo código, **entonces** ve "Ya existe un trámite con ese código".
4. **Dado** un trámite, **cuando** el administrador cambia el costo o los requisitos, **entonces** la ficha pública muestra los nuevos datos.
5. **Dado** un trámite sin registros de estudiantes, **cuando** lo elimina y confirma, **entonces** desaparece. **Dado** un trámite con registros, **cuando** intenta eliminarlo, **entonces** el sistema lo impide y le ofrece desactivarlo.
6. **Dado** un trámite desactivado, **entonces** no aparece en la guía pública, pero los estudiantes que ya lo tenían conservan su registro.
7. **Dado** el administrador, **cuando** ingresa un % de UIT, **entonces** puede calcular el costo sugerido con la UIT vigente.
8. **Dado** un estudiante, **cuando** intenta llamar a un endpoint de administración, **entonces** el servidor responde 403.

---

### Historia 5 — Administrar usuarios y registros (Prioridad: P3)

El administrador crea cuentas de estudiante o de administrador, las edita, las activa o desactiva, restablece contraseñas, y consulta los registros de trámites de los estudiantes para actualizar su estado oficial con una observación.

**Por qué esta prioridad**: las cuentas no se autoregistran; la oficina las crea.

**Prueba independiente**: crear un estudiante nuevo, iniciar sesión con él, desactivarlo y comprobar que ya no puede entrar.

**Escenarios de aceptación**:

1. **Dado** un administrador, **cuando** crea un usuario con DNI, nombres, apellidos, rol y contraseña temporal, **entonces** la cuenta queda activa y obligada a cambiar la contraseña en su primer ingreso.
2. **Dado** un DNI ya registrado, **cuando** intenta crear otra cuenta, **entonces** ve "Ya existe un usuario con ese DNI".
3. **Dado** un administrador, **cuando** desactiva una cuenta, **entonces** las sesiones abiertas de esa cuenta se revocan.
4. **Dado** un administrador, **cuando** intenta desactivarse o quitarse el rol de administrador a sí mismo, **entonces** el sistema lo impide (siempre debe quedar al menos un administrador activo).
5. **Dado** un administrador, **cuando** abre "Registros", **entonces** ve los trámites de todos los estudiantes filtrables por estado, trámite o DNI, y puede cambiar el estado agregando una observación que el estudiante verá.
6. **Dado** cualquier cambio de este tipo, **entonces** queda en la auditoría.

---

### Casos límite

- La API no responde: la guía muestra el mensaje de error de carga de la versión 1 adaptado ("No se pudieron cargar los datos de los trámites").
- Un trámite en la lista local fue eliminado del catálogo: se descarta al cargar.
- El JWT vence mientras el estudiante marca requisitos: la API responde 401, la interfaz avisa "Tu sesión terminó" y lleva al login conservando la página.
- Requisitos editados por el administrador después de que un estudiante marcó su checklist: las marcas de requisitos que ya no existen se ignoran; las que siguen existiendo se conservan.
- Costos en texto ("Según MINEDU", "Según contrata"): se muestran como texto y no suman en los totales, igual que en la versión 1.
- Procesos que solo están en el MPA (códigos `M16.1`, `M16.2`): se muestran con la etiqueta "Solo MPA" y se administran como cualquier trámite.
- Dos pestañas abiertas del mismo estudiante: la última escritura gana; al recargar se ve el estado guardado.
- El código de un trámite no se puede cambiar después de crearlo, porque las rutas frecuentes, las intenciones del buscador y los procesos del MPA lo referencian. Si un código del TUPA cambia, se crea el trámite nuevo y se desactiva el anterior.
- Una ruta frecuente que incluye un trámite desactivado o eliminado se sigue mostrando sin ese trámite; si se queda sin trámites, se oculta.
- Al marcar el último requisito de un registro en estado "Por iniciar", el estado pasa solo a "Requisitos listos".

### Diferencias aceptadas respecto de la versión 1

- La barra de navegación tiene un quinto enlace para la cuenta ("Ingresar", "Mis trámites" o "Panel admin"); en celular se muestra como un ícono para no desbordar la barra.
- Al elegir un perfil, las rutas frecuentes también se filtran. La versión 1 solo filtraba el catálogo, aunque su propio LEEME indica que "la ruta aparece al filtrar por ese perfil".
- Los enlaces directos aceptan la dirección legible de la ficha (`#constancia-de-estudios`), que la versión 1 escribía en la barra de direcciones pero no sabía abrir.

---

## Requisitos *(obligatorio)*

### Requisitos funcionales

**Guía pública (Historia 1)**

- **RF-01**: El sistema DEBE mostrar la guía pública sin iniciar sesión, con la misma interfaz, textos y comportamiento de la versión 1.
- **RF-02**: El sistema DEBE obtener trámites, categorías, perfiles, programas, semestres, rutas, glosario, configuración del buscador y procesos del MPA desde la API (base de datos), ya no desde archivos JSON.
- **RF-03**: El buscador DEBE conservar el puntaje por nombre, requisitos y sinónimos, la detección de intenciones y el resaltado de palabras.
- **RF-04**: La ficha DEBE mostrar los requisitos del MPA cuando existan (más detallados) y los del TUPA en caso contrario, junto con la nota de diferencia de montos TUPA/MPA.
- **RF-05**: La lista de un visitante DEBE guardarse en el navegador (`localStorage`, clave `mahp-lista`), como en la versión 1.
- **RF-06**: El FUT DEBE poder llenarse, validarse, previsualizarse, copiarse e imprimirse sin cuenta.

**Autenticación (Historia 2)**

- **RF-07**: El sistema DEBE autenticar con DNI (exactamente 8 dígitos) y contraseña.
- **RF-08**: El sistema DEBE exigir el cambio de contraseña cuando la cuenta tiene una contraseña temporal.
- **RF-09**: Las contraseñas DEBEN tener al menos 8 caracteres, con letras y números.
- **RF-10**: El sistema DEBE bloquear el inicio de sesión tras 5 intentos fallidos para un mismo DNI, o 30 desde una misma IP, en 15 minutos. (El límite por IP es más alto porque los laboratorios del instituto comparten una IP pública.)
- **RF-11**: El sistema DEBE permitir cerrar sesión y revocar la sesión en el servidor.
- **RF-12**: No DEBE existir autoregistro; solo el administrador crea cuentas.

**Registros del estudiante (Historia 3)**

- **RF-13**: El estudiante DEBE poder agregar y quitar trámites de "Mis trámites" (máximo un registro activo por trámite).
- **RF-14**: El estudiante DEBE poder marcar y desmarcar requisitos de cada registro (checklist), y la marca DEBE persistir.
- **RF-15**: Cada registro DEBE tener uno de estos estados: Por iniciar, Requisitos listos, Pagado, Presentado, En evaluación, Observado, Finalizado, Cancelado.
- **RF-16**: El registro DEBE guardar número de recibo, número de expediente, fecha de presentación y notas del estudiante.
- **RF-17**: Cada cambio de estado DEBE quedar en el historial del registro con fecha y autor.
- **RF-18**: Al iniciar sesión, la lista local DEBE importarse a la cuenta sin duplicados.
- **RF-19**: El FUT DEBE precargar los datos del perfil del usuario con sesión y permitir guardarlos en el perfil.
- **RF-20**: La fecha estimada de un registro presentado DEBE calcularse sumando días hábiles a la fecha de presentación.

**Panel de administración (Historias 4 y 5)**

- **RF-21**: El administrador DEBE poder listar, buscar, filtrar y paginar trámites.
- **RF-22**: El administrador DEBE poder crear, ver, editar y eliminar trámites con: código, nombre, categoría, requisitos (lista ordenada), % UIT, costo (número o texto), plazo en días hábiles, dónde empieza, quién resuelve, activo y "solo MPA".
- **RF-23**: El sistema DEBE impedir eliminar un trámite con registros de estudiantes y ofrecer desactivarlo.
- **RF-24**: El administrador DEBE poder actualizar el valor de la UIT.
- **RF-25**: El administrador DEBE poder crear usuarios de rol estudiante o administrador, editarlos, activarlos o desactivarlos y restablecer su contraseña.
- **RF-26**: El sistema DEBE impedir que el último administrador activo se desactive o pierda su rol.
- **RF-27**: El administrador DEBE poder listar los registros de todos los estudiantes y cambiar su estado con una observación.
- **RF-28**: El sistema DEBE registrar en auditoría toda creación, edición o eliminación hecha en el panel, y los inicios de sesión.
- **RF-29**: El panel DEBE mostrar indicadores: trámites activos, estudiantes, registros por estado.

### Entidades clave

- **Trámite**: procedimiento del TUPA o proceso del MPA que se muestra en la guía. Código, nombre, categoría, requisitos, costo, % UIT, plazo, ventanilla de inicio, autoridad que resuelve, activo.
- **Requisito**: documento o condición que pide un trámite, en orden.
- **Proceso MPA**: descripción, requisitos detallados, pasos internos (quién hace qué) y página del manual; se vincula con uno o más trámites.
- **Categoría**: agrupa trámites y define a qué perfiles aplica.
- **Configuración**: UIT, perfiles, programas, semestres, rutas frecuentes, glosario y diccionario del buscador.
- **Usuario**: persona con cuenta; DNI, nombres, rol, datos para el FUT, estado activo.
- **Registro**: trámite que un estudiante sigue; estado, checklist, recibo, expediente, fechas, observación.
- **Historial de registro**: cada cambio de estado.
- **Sesión**: inicio de sesión revocable.
- **Auditoría**: rastro de acciones administrativas.

---

## Criterios de éxito *(obligatorio)*

- **CE-01**: Las capturas de la guía pública en React y en la versión 1 coinciden visualmente en escritorio (1280 px) y celular (390 px).
- **CE-02**: Un estudiante encuentra un trámite, lo agrega y marca sus requisitos en menos de 2 minutos en su primer uso.
- **CE-03**: El 100 % de los endpoints de administración responden 401 sin sesión y 403 con sesión de estudiante (verificado por pruebas automáticas).
- **CE-04**: Un administrador actualiza el costo de un trámite sin tocar archivos y el cambio se ve en la guía en el siguiente refresco.
- **CE-05**: La guía pública carga los datos en una sola petición y queda utilizable en menos de 3 segundos en una conexión 4G.
- **CE-06**: El despliegue en cPanel se completa siguiendo `quickstart.md` sin instalar software en el servidor.

---

## Supuestos

- El hosting es cPanel con PHP 8.1 o superior, MySQL 5.7+/MariaDB 10.4+ y `mod_rewrite` (habitual en cPanel). Confirmado con las capturas de phpMyAdmin del instituto.
- La base se crea desde cPanel (los nombres llevan el prefijo de la cuenta, por ejemplo `tecnol10_guia`); el script SQL crea tablas y datos, no la base.
- No hay servidor de correo configurado: la recuperación de contraseña la hace el administrador (restablecer contraseña), no un enlace por correo.
- El estado de los registros lo actualiza principalmente el propio estudiante; el administrador puede corregirlo y dejar observaciones. Si la oficina adopta el panel, el flujo no cambia.
- Los usuarios no adjuntan archivos; entregan los documentos en Mesa de partes, como indica el MPA.
- El FUT sigue siendo el "modelo genérico" de la versión 1 hasta que el instituto apruebe el oficial.
