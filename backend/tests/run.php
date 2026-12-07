<?php
/**
 * Pruebas de integración de la API (principio VIII de la constitución).
 * Requieren la API corriendo y la base recién cargada con database/guia_tramites.sql.
 *
 *   php -S 127.0.0.1:8000 -t public public/index.php      (en otra terminal, dentro de backend/)
 *   API_URL=http://127.0.0.1:8000/api php tests/run.php
 *
 * Cada prueba cita el requisito de la especificación que verifica.
 */
declare(strict_types=1);

$BASE = rtrim(getenv('API_URL') ?: 'http://127.0.0.1:8000/api', '/');

final class Cliente
{
    public ?string $cookie = null;

    public function __construct(private string $base) {}

    /** @return array{0:int,1:mixed,2:array} [estado, json, cabeceras] */
    public function pedir(string $metodo, string $ruta, ?array $cuerpo = null, bool $csrf = true): array
    {
        $ch = curl_init($this->base . $ruta);
        $cab = ['Accept: application/json'];
        if ($csrf) {
            $cab[] = 'X-Requested-With: XMLHttpRequest';
        }
        if ($cuerpo !== null) {
            $cab[] = 'Content-Type: application/json';
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($cuerpo));
        }
        if ($this->cookie) {
            $cab[] = 'Cookie: guia_token=' . $this->cookie;
        }
        $cabeceras = [];
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST  => $metodo,
            CURLOPT_HTTPHEADER     => $cab,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADERFUNCTION => function ($c, $linea) use (&$cabeceras) {
                if (str_contains($linea, ':')) {
                    [$k, $v] = explode(':', $linea, 2);
                    $cabeceras[strtolower(trim($k))][] = trim($v);
                }
                return strlen($linea);
            },
        ]);
        $resp = curl_exec($ch);
        $estado = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        foreach ($cabeceras['set-cookie'] ?? [] as $sc) {
            if (preg_match('/^guia_token=([^;]*)/', $sc, $m)) {
                $this->cookie = $m[1] === '' ? null : $m[1];
            }
        }
        return [$estado, json_decode((string) $resp, true), $cabeceras];
    }

    public function get(string $r): array { return $this->pedir('GET', $r); }
    public function post(string $r, array $b = []): array { return $this->pedir('POST', $r, $b); }
    public function put(string $r, array $b = []): array { return $this->pedir('PUT', $r, $b); }
    public function patch(string $r, array $b = []): array { return $this->pedir('PATCH', $r, $b); }
    public function delete(string $r): array { return $this->pedir('DELETE', $r); }

    public function login(string $dni, string $pw): array
    {
        return $this->post('/auth/login', ['dni' => $dni, 'password' => $pw]);
    }
}

$ok = 0;
$fallos = [];
function prueba(string $nombre, callable $fn): void
{
    global $ok, $fallos;
    try {
        $fn();
        $ok++;
        echo "  ✓ $nombre\n";
    } catch (Throwable $e) {
        $fallos[] = $nombre;
        echo "  ✗ $nombre\n      → " . $e->getMessage() . "\n";
    }
}
function igual(mixed $esperado, mixed $real, string $msg = ''): void
{
    if ($esperado !== $real) {
        throw new RuntimeException(($msg ? "$msg: " : '') . 'se esperaba ' . json_encode($esperado, JSON_UNESCAPED_UNICODE) . ', llegó ' . json_encode($real, JSON_UNESCAPED_UNICODE));
    }
}
function cierto(bool $c, string $msg): void
{
    if (!$c) {
        throw new RuntimeException($msg);
    }
}

$suf = substr((string) time(), -5);
$dniNuevo = '7' . str_pad((string) random_int(0, 9999999), 7, '0', STR_PAD_LEFT);
$anon = new Cliente($BASE);
$admin = new Cliente($BASE);
$est = new Cliente($BASE);
$nuevo = new Cliente($BASE);

echo "\nGuía pública (Historia 1)\n";
prueba('RF-01/02 GET /guia responde sin sesión con 94 trámites, MPA y configuración', function () use ($anon) {
    [$s, $d] = $anon->get('/guia');
    igual(200, $s);
    cierto(count($d['tramites']) >= 94, 'faltan trámites');
    cierto(count($d['mpa']['procesos']) === 38, 'faltan procesos MPA');
    foreach (['uit', 'categorias', 'perfiles', 'programas', 'semestres', 'rutas', 'glosario', 'buscador'] as $k) {
        cierto(array_key_exists($k, $d), "falta $k");
    }
    $c = array_values(array_filter($d['tramites'], fn ($t) => $t['codigo'] === '9.1'))[0];
    igual('Según MINEDU', $c['costo'], 'costo en texto');
});
prueba('GET /salud indica que la base responde', function () use ($anon) {
    [$s, $d] = $anon->get('/salud');
    igual(200, $s);
    igual(true, $d['db']);
});
prueba('Ruta inexistente → 404', function () use ($anon) {
    igual(404, $anon->get('/no-existe')[0]);
});

echo "\nInicio de sesión (Historia 2)\n";
prueba('CSRF: POST sin cabecera X-Requested-With → 403', function () use ($anon) {
    igual(403, $anon->pedir('POST', '/auth/login', ['dni' => '70000001', 'password' => 'Estudiante2026'], false)[0]);
});
prueba('RF-07 DNI con formato inválido → 422 con mensaje por campo', function () use ($anon) {
    [$s, $d] = $anon->login('1234', 'x');
    igual(422, $s);
    igual('El DNI debe tener 8 dígitos.', $d['campos']['dni']);
});
prueba('RF-07 contraseña incorrecta → 401 sin revelar si el DNI existe', function () use ($anon) {
    [$s, $d] = $anon->login('70000001', 'incorrecta1');
    igual(401, $s);
    igual('DNI o contraseña incorrectos.', $d['error']);
    [$s2, $d2] = $anon->login('79999998', 'incorrecta1');
    igual($d['error'], $d2['error'], 'mismo mensaje para DNI inexistente');
});
prueba('RF-07 login correcto del administrador: cookie HttpOnly, SameSite=Strict', function () use ($admin) {
    [$s, $d, $h] = $admin->login('10000001', 'Admin2026');
    igual(200, $s);
    igual('administrador', $d['usuario']['rol']);
    cierto(!isset($d['usuario']['passwordHash']) && !isset($d['usuario']['password_hash']), 'expone el hash');
    $sc = implode(' ', $h['set-cookie'] ?? []);
    cierto(stripos($sc, 'httponly') !== false, 'cookie sin HttpOnly');
    cierto(stripos($sc, 'samesite=strict') !== false, 'cookie sin SameSite=Strict');
});
prueba('Login del estudiante de prueba y GET /auth/yo', function () use ($est) {
    igual(200, $est->login('70000001', 'Estudiante2026')[0]);
    [$s, $d] = $est->get('/auth/yo');
    igual(200, $s);
    igual('70000001', $d['usuario']['dni']);
});
prueba('RF-10 cinco fallos para un DNI → el sexto intento responde 429', function () use ($BASE) {
    $c = new Cliente($BASE);
    $dni = '6' . str_pad((string) random_int(0, 9999999), 7, '0', STR_PAD_LEFT);
    for ($i = 0; $i < 5; $i++) {
        igual(401, $c->login($dni, 'mala12345')[0]);
    }
    igual(429, $c->login($dni, 'mala12345')[0]);
});
prueba('Sin sesión, /auth/yo → 401', function () use ($anon) {
    igual(401, $anon->get('/auth/yo')[0]);
});
prueba('JWT alterado → 401', function () use ($BASE, $est) {
    $c = new Cliente($BASE);
    $partes = explode('.', $est->cookie);
    $carga = json_decode(base64_decode(strtr($partes[1], '-_', '+/')), true);
    $carga['rol'] = 'administrador';
    $partes[1] = rtrim(strtr(base64_encode(json_encode($carga)), '+/', '-_'), '=');
    $c->cookie = implode('.', $partes);
    igual(401, $c->get('/auth/yo')[0]);
});

echo "\nPermisos del panel (CE-03)\n";
$rutasAdmin = ['/admin/resumen', '/admin/tramites', '/admin/tramites/1', '/admin/usuarios', '/admin/registros', '/admin/auditoria'];
prueba('Sin sesión, todos los GET de administración → 401', function () use ($anon, $rutasAdmin) {
    foreach ($rutasAdmin as $r) {
        igual(401, $anon->get($r)[0], $r);
    }
    igual(401, $anon->post('/admin/tramites', ['codigo' => 'X'])[0]);
});
prueba('Con sesión de estudiante, todos los endpoints de administración → 403', function () use ($est, $rutasAdmin) {
    foreach ($rutasAdmin as $r) {
        igual(403, $est->get($r)[0], $r);
    }
    igual(403, $est->post('/admin/usuarios', ['dni' => '12345678'])[0]);
    igual(403, $est->delete('/admin/tramites/1')[0]);
    igual(403, $est->put('/admin/configuracion/uit', ['uit' => 1])[0]);
});

echo "\nUsuarios (Historia 5)\n";
$idNuevo = null;
prueba('RF-25 el administrador crea un estudiante con contraseña temporal', function () use ($admin, $dniNuevo, &$idNuevo) {
    [$s, $d] = $admin->post('/admin/usuarios', ['dni' => $dniNuevo, 'nombres' => 'Ana', 'apellidos' => 'Quispe Prueba', 'rol' => 'estudiante', 'password' => 'Temporal2026', 'programa' => 'Electricidad Industrial', 'semestre' => 'II']);
    igual(201, $s);
    igual(true, $d['debeCambiarPassword']);
    $idNuevo = $d['id'];
});
prueba('RF-25 DNI duplicado → 409', function () use ($admin, $dniNuevo) {
    [$s, $d] = $admin->post('/admin/usuarios', ['dni' => $dniNuevo, 'nombres' => 'Otra', 'apellidos' => 'Persona', 'rol' => 'estudiante', 'password' => 'Temporal2026']);
    igual(409, $s);
    igual('Ya existe un usuario con ese DNI.', $d['error']);
});
prueba('RF-09 contraseña débil y rol inválido → 422', function () use ($admin) {
    [$s, $d] = $admin->post('/admin/usuarios', ['dni' => '71234567', 'nombres' => 'X', 'apellidos' => 'Y', 'rol' => 'superusuario', 'password' => 'abc']);
    igual(422, $s);
    cierto(isset($d['campos']['password'], $d['campos']['rol'], $d['campos']['nombres']), 'faltan errores por campo');
});
prueba('RF-08 el nuevo usuario debe cambiar su contraseña antes de usar el sistema', function () use ($nuevo, $dniNuevo) {
    igual(200, $nuevo->login($dniNuevo, 'Temporal2026')[0]);
    [$s, $d] = $nuevo->get('/registros');
    igual(403, $s);
    igual('DEBE_CAMBIAR_PASSWORD', $d['codigo']);
    igual(422, $nuevo->post('/auth/cambiar-password', ['actual' => 'Temporal2026', 'nueva' => 'Temporal2026'])[0]);
    igual(422, $nuevo->post('/auth/cambiar-password', ['actual' => 'otra12345', 'nueva' => 'NuevaClave2026'])[0]);
    [$s, $d] = $nuevo->post('/auth/cambiar-password', ['actual' => 'Temporal2026', 'nueva' => 'NuevaClave2026']);
    igual(200, $s);
    igual(false, $d['usuario']['debeCambiarPassword']);
    igual(200, $nuevo->get('/registros')[0]);
});
prueba('RF-26 el administrador no puede desactivarse a sí mismo', function () use ($admin) {
    [$s] = $admin->put('/admin/usuarios/1', ['activo' => false]);
    igual(409, $s);
    [$s] = $admin->put('/admin/usuarios/1', ['rol' => 'estudiante']);
    igual(409, $s);
});
prueba('RF-25 búsqueda de usuarios por DNI', function () use ($admin, $dniNuevo) {
    [$s, $d] = $admin->get('/admin/usuarios?q=' . $dniNuevo);
    igual(200, $s);
    igual(1, $d['total']);
});

echo "\nMis trámites (Historia 3)\n";
$idReg = null;
prueba('RF-13 agregar un trámite crea el registro "por iniciar"; repetirlo no lo duplica', function () use ($nuevo, &$idReg) {
    [$s, $d] = $nuevo->post('/registros', ['tramite' => '2.7']);
    igual(201, $s);
    igual('por_iniciar', $d['estado']);
    $idReg = $d['id'];
    [$s2, $d2] = $nuevo->post('/registros', ['tramite' => '2.7']);
    igual(200, $s2);
    igual($idReg, $d2['id']);
});
prueba('RF-13 trámite inexistente → 404', function () use ($nuevo) {
    igual(404, $nuevo->post('/registros', ['tramite' => 'ZZZ'])[0]);
});
prueba('RF-18 importar la lista local sin duplicar e ignorando códigos inválidos', function () use ($nuevo) {
    [$s, $d] = $nuevo->post('/registros/importar', ['tramites' => ['2.7', '5.4', '5.4', 'NOEXISTE']]);
    igual(200, $s);
    igual(['2.7', '5.4'], array_column(array_column($d, 'tramite'), 'codigo'));
});
prueba('RF-14 marcar requisitos se guarda', function () use ($nuevo, &$idReg) {
    [$s, $d] = $nuevo->patch("/registros/$idReg", ['requisitosMarcados' => ['FUT', 'Recibo']]);
    igual(200, $s);
    igual(['FUT', 'Recibo'], $d['requisitosMarcados']);
});
prueba('RF-15/16/17 pasar a "pagado" con recibo y a "presentado" con expediente deja historial', function () use ($nuevo, &$idReg) {
    igual(200, $nuevo->patch("/registros/$idReg", ['estado' => 'pagado', 'nroRecibo' => '001-0042'])[0]);
    $hoy = date('Y-m-d');
    [$s, $d] = $nuevo->patch("/registros/$idReg", ['estado' => 'presentado', 'nroExpediente' => 'EXP-2026-155', 'fechaPresentacion' => $hoy]);
    igual(200, $s);
    igual('EXP-2026-155', $d['nroExpediente']);
    igual(['por_iniciar', 'pagado', 'presentado'], array_column($d['historial'], 'estadoNuevo'));
    cierto($d['fechaEstimada'] !== null && $d['fechaEstimada'] > $hoy, 'RF-20 falta la fecha estimada');
});
prueba('RF-15 estado desconocido y fecha futura → 422', function () use ($nuevo, &$idReg) {
    [$s, $d] = $nuevo->patch("/registros/$idReg", ['estado' => 'aprobadisimo', 'fechaPresentacion' => '2999-01-01']);
    igual(422, $s);
    cierto(isset($d['campos']['estado'], $d['campos']['fechaPresentacion']), 'faltan errores');
});
prueba('Aislamiento: otro estudiante no puede ver, editar ni borrar el registro → 404', function () use ($est, &$idReg) {
    igual(404, $est->get("/registros/$idReg")[0]);
    igual(404, $est->patch("/registros/$idReg", ['estado' => 'cancelado'])[0]);
    igual(404, $est->delete("/registros/$idReg")[0]);
});
prueba('RF-19 el perfil guarda los datos del FUT y valida el celular', function () use ($nuevo) {
    igual(422, $nuevo->put('/perfil', ['celular' => '12345'])[0]);
    [$s, $d] = $nuevo->put('/perfil', ['celular' => '987654321', 'domicilio' => 'Jr. Lima 100', 'dni' => '00000000', 'rol' => 'administrador']);
    igual(200, $s);
    igual('987654321', $d['usuario']['celular']);
    igual('estudiante', $d['usuario']['rol'], 'no debe poder cambiar su rol');
});

echo "\nCatálogo de trámites (Historia 4)\n";
$codigo = "T$suf";
$idT = null;
prueba('RF-21 listar con búsqueda y filtro', function () use ($admin) {
    [$s, $d] = $admin->get('/admin/tramites?q=constancia&porPagina=5');
    igual(200, $s);
    cierto($d['total'] > 0 && count($d['datos']) <= 5, 'paginación');
    [$s, $d] = $admin->get('/admin/tramites?categoria=titulo');
    cierto($d['total'] > 0 && count(array_filter($d['datos'], fn ($t) => $t['categoria'] !== 'titulo')) === 0, 'filtro de categoría');
});
prueba('RF-22 crear trámite → aparece en la guía pública', function () use ($admin, $anon, $codigo, &$idT) {
    [$s, $d] = $admin->post('/admin/tramites', [
        'codigo' => $codigo, 'nombre' => 'Trámite de prueba automática', 'categoria' => 'documentos',
        'requisitos' => ['FUT', 'Recibo', 'Copia de DNI'], 'porcentajeUIT' => 0.5, 'costo' => 27.5,
        'plazoDias' => 5, 'inicio' => 'Mesa de partes', 'resuelve' => 'Secretaría Académica',
    ]);
    igual(201, $s);
    $idT = $d['id'];
    igual(27.5, $d['costo']);
    $g = $anon->get('/guia')[1];
    cierto(in_array($codigo, array_column($g['tramites'], 'codigo'), true), 'no aparece en /guia');
});
prueba('RF-22 código duplicado → 409; datos inválidos → 422', function () use ($admin, $codigo) {
    igual(409, $admin->post('/admin/tramites', ['codigo' => $codigo, 'nombre' => 'Otro', 'categoria' => 'documentos', 'costo' => 0, 'plazoDias' => 1, 'inicio' => 'Caja', 'resuelve' => 'Caja'])[0]);
    [$s, $d] = $admin->post('/admin/tramites', ['codigo' => 'con espacio', 'nombre' => 'X', 'categoria' => 'inventada', 'costo' => -3, 'plazoDias' => 0]);
    igual(422, $s);
    foreach (['codigo', 'nombre', 'categoria', 'costo', 'plazoDias', 'inicio', 'resuelve'] as $c) {
        cierto(isset($d['campos'][$c]), "falta el error de $c");
    }
});
prueba('RF-22 editar costo (texto) y requisitos; el código no cambia', function () use ($admin, $anon, $codigo, &$idT) {
    [$s, $d] = $admin->put("/admin/tramites/$idT", [
        'codigo' => 'OTRO', 'nombre' => 'Trámite de prueba editado', 'categoria' => 'documentos', 'requisitos' => ['Recibo'],
        'porcentajeUIT' => 0, 'costo' => 'Según contrata', 'plazoDias' => 10, 'inicio' => 'Caja', 'resuelve' => 'Unidad Administrativa', 'activo' => true,
    ]);
    igual(200, $s);
    igual($codigo, $d['codigo']);
    igual('Según contrata', $d['costo']);
    $t = array_values(array_filter($anon->get('/guia')[1]['tramites'], fn ($t) => $t['codigo'] === $codigo))[0];
    igual(['Recibo'], $t['requisitos']);
    igual('Trámite de prueba editado', $t['nombre']);
});
prueba('RF-23 un trámite con registros no se elimina (409); desactivado sale de la guía', function () use ($admin, $anon, $nuevo, $codigo, &$idT) {
    igual(201, $nuevo->post('/registros', ['tramite' => $codigo])[0]);
    [$s, $d] = $admin->delete("/admin/tramites/$idT");
    igual(409, $s);
    igual(1, $d['registros']);
    igual(200, $admin->put("/admin/tramites/$idT", ['nombre' => 'Trámite de prueba editado', 'categoria' => 'documentos', 'costo' => 5, 'plazoDias' => 1, 'inicio' => 'Caja', 'resuelve' => 'Caja', 'activo' => false])[0]);
    cierto(!in_array($codigo, array_column($anon->get('/guia')[1]['tramites'], 'codigo'), true), 'sigue en /guia');
    $mios = array_column(array_column($nuevo->get('/registros')[1], 'tramite'), 'codigo');
    cierto(in_array($codigo, $mios, true), 'el estudiante perdió su registro');
});
prueba('RF-23 sin registros se elimina (204)', function () use ($admin, $nuevo, &$idT) {
    $reg = array_values(array_filter($nuevo->get('/registros')[1], fn ($r) => $r['tramite']['id'] === $idT))[0];
    igual(204, $nuevo->delete('/registros/' . $reg['id'])[0]);
    igual(204, $admin->delete("/admin/tramites/$idT")[0]);
    igual(404, $admin->get("/admin/tramites/$idT")[0]);
});
prueba('RF-24 actualizar la UIT', function () use ($admin, $anon) {
    igual(422, $admin->put('/admin/configuracion/uit', ['uit' => 5])[0]);
    igual(200, $admin->put('/admin/configuracion/uit', ['uit' => 5350])[0]);
    igual(5350, $anon->get('/guia')[1]['uit']);
    igual(200, $admin->put('/admin/configuracion/uit', ['uit' => 5500])[0]);
});

echo "\nSeguimiento por la oficina (Historia 5)\n";
prueba('RF-27 observar un registro exige observación y el estudiante la ve', function () use ($admin, $nuevo, &$idReg) {
    igual(422, $admin->patch("/admin/registros/$idReg", ['estado' => 'observado'])[0]);
    [$s, $d] = $admin->patch("/admin/registros/$idReg", ['estado' => 'observado', 'observacion' => 'Falta la copia del DNI.']);
    igual(200, $s);
    [$s, $d] = $nuevo->get("/registros/$idReg");
    igual('observado', $d['estado']);
    igual('Falta la copia del DNI.', $d['observacion']);
    igual('administrador', end($d['historial'])['autorRol']);
});
prueba('RF-27 filtrar registros por estado', function () use ($admin) {
    [$s, $d] = $admin->get('/admin/registros?estado=observado');
    igual(200, $s);
    cierto(count(array_filter($d['datos'], fn ($r) => $r['estado'] !== 'observado')) === 0, 'filtro');
    cierto(isset($d['datos'][0]['usuario']['dni']), 'falta el usuario');
});
prueba('RF-25 desactivar una cuenta revoca sus sesiones', function () use ($admin, $nuevo, &$idNuevo) {
    igual(200, $admin->put("/admin/usuarios/$idNuevo", ['activo' => false])[0]);
    igual(401, $nuevo->get('/auth/yo')[0]);
    [$s, $d] = (new Cliente($GLOBALS['BASE']))->login($GLOBALS['dniNuevo'], 'NuevaClave2026');
    igual(401, $s);
    igual('Tu cuenta está desactivada. Comunícate con la oficina.', $d['error']);
});
prueba('RF-25 restablecer contraseña obliga a cambiarla', function () use ($admin, $BASE, $dniNuevo, &$idNuevo) {
    igual(200, $admin->put("/admin/usuarios/$idNuevo", ['activo' => true])[0]);
    [$s, $d] = $admin->post("/admin/usuarios/$idNuevo/restablecer-password", ['password' => 'Reinicio2026']);
    igual(200, $s);
    igual(true, $d['debeCambiarPassword']);
    $c = new Cliente($BASE);
    igual(200, $c->login($dniNuevo, 'Reinicio2026')[0]);
    igual(403, $c->get('/registros')[0]);
});
prueba('RF-29 resumen del panel', function () use ($admin) {
    [$s, $d] = $admin->get('/admin/resumen');
    igual(200, $s);
    cierto($d['tramitesActivos'] >= 94 && $d['administradores'] >= 1 && isset($d['registrosPorEstado']['observado']), 'datos del resumen');
});
prueba('RF-28 la auditoría registra las acciones del panel', function () use ($admin) {
    [$s, $d] = $admin->get('/admin/auditoria?porPagina=100');
    igual(200, $s);
    $acciones = array_map(fn ($a) => $a['accion'] . ':' . $a['entidad'], $d['datos']);
    foreach (['crear:tramite', 'editar:tramite', 'eliminar:tramite', 'crear:usuario', 'editar:usuario', 'editar:registro', 'login:usuario'] as $a) {
        cierto(in_array($a, $acciones, true), "falta $a en la auditoría");
    }
});
prueba('RF-11 cerrar sesión revoca el token aunque se reutilice', function () use ($BASE) {
    $c = new Cliente($BASE);
    $c->login('70000001', 'Estudiante2026');
    $token = $c->cookie;
    igual(204, $c->post('/auth/logout')[0]);
    $c->cookie = $token;
    igual(401, $c->get('/auth/yo')[0]);
});

echo "\nResultado: $ok correctas, " . count($fallos) . " fallidas\n";
exit($fallos ? 1 : 0);
