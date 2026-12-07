<?php
/**
 * Genera database/guia_tramites.sql a partir de los JSON originales de data/.
 *
 * Uso:   php database/generar-sql.php > database/guia_tramites.sql
 *
 * El script resultante crea las tablas, carga los 92 trámites del TUPA, los procesos del MPA,
 * la configuración de la guía y dos usuarios de prueba (un administrador y un estudiante).
 * Se importa desde phpMyAdmin en una base vacía creada en cPanel.
 */
declare(strict_types=1);

$dataDir = __DIR__ . '/../data';
$leer = static function (string $archivo) use ($dataDir): array {
    $ruta = "$dataDir/$archivo";
    $json = json_decode((string) file_get_contents($ruta), true);
    if (!is_array($json)) {
        fwrite(STDERR, "No se pudo leer $ruta\n");
        exit(1);
    }
    return $json;
};

$tramitesJson = $leer('tramites.json');
$config      = $leer('configuracion.json');
$rutas       = $leer('rutas.json');
$glosario    = $leer('glosario.json');
$buscador    = $leer('buscador.json');
$mpa         = $leer('mpa.json');

/** Literal SQL seguro para MySQL/MariaDB (modo por defecto, con escapes de barra invertida). */
function q(mixed $v): string
{
    if ($v === null) {
        return 'NULL';
    }
    if (is_bool($v)) {
        return $v ? '1' : '0';
    }
    if (is_int($v) || is_float($v)) {
        return (string) $v;
    }
    $s = str_replace(['\\', "\0", "\n", "\r", "'", "\x1a"], ['\\\\', '\\0', '\\n', '\\r', "\\'", '\\Z'], (string) $v);
    return "'" . $s . "'";
}

function j(mixed $v): string
{
    return q(json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
}

$out = [];
$o = static function (string $linea = '') use (&$out): void { $out[] = $linea; };

$fecha = date('Y-m-d H:i');
$o('-- =====================================================================');
$o('-- Guía de Trámites – IESP Manuel Antonio Hierro Pozo');
$o('-- Script de base de datos para MySQL 5.7+ / MariaDB 10.4+ (cPanel)');
$o("-- Generado automáticamente el $fecha con database/generar-sql.php");
$o('-- Fuente: data/*.json (TUPA 2026 y Manual de Procesos Académicos 2025–2031)');
$o('--');
$o('-- CÓMO USARLO EN CPANEL');
$o('--   1. cPanel → "Manage My Databases": crear la base (p. ej. tecnol10_guia)');
$o('--      y un usuario (p. ej. tecnol10_guiaapp) con ALL PRIVILEGES sobre ella.');
$o('--   2. phpMyAdmin → seleccionar esa base → pestaña "Importar" → elegir este archivo.');
$o('--   (En cPanel no se usa CREATE DATABASE: la base se crea desde la interfaz.)');
$o('--');
$o('-- USUARIOS DE PRUEBA (cambiar o desactivar antes de producción)');
$o('--   Administrador → DNI 10000001 · contraseña Admin2026');
$o('--   Estudiante    → DNI 70000001 · contraseña Estudiante2026');
$o('-- =====================================================================');
$o();
$o('SET NAMES utf8mb4;');
$o("SET time_zone = '-05:00';");
$o('SET FOREIGN_KEY_CHECKS = 0;');
foreach (['auditoria', 'registro_historial', 'registros', 'intentos_login', 'sesiones', 'mpa_proceso_tramite', 'mpa_procesos',
             'tramite_requisitos', 'tramites', 'categorias', 'configuracion', 'usuarios'] as $t) {
    $o("DROP TABLE IF EXISTS `$t`;");
}
$o('SET FOREIGN_KEY_CHECKS = 1;');
$o();

$ddl = <<<'SQL'
-- ---------------------------------------------------------------------
-- Esquema
-- ---------------------------------------------------------------------

CREATE TABLE `usuarios` (
  `id`                    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `dni`                   CHAR(8)      NOT NULL COMMENT 'Usuario de acceso: 8 dígitos',
  `nombres`               VARCHAR(100) NOT NULL,
  `apellidos`             VARCHAR(100) NOT NULL,
  `rol`                   ENUM('estudiante','administrador') NOT NULL DEFAULT 'estudiante',
  `email`                 VARCHAR(150) NULL,
  `celular`               VARCHAR(9)   NULL,
  `condicion`             VARCHAR(20)  NOT NULL DEFAULT 'Estudiante' COMMENT 'Estudiante, Egresado, Postulante u Otro (para el FUT)',
  `programa`              VARCHAR(120) NULL,
  `semestre`              VARCHAR(4)   NULL,
  `codigo_estudiante`     VARCHAR(30)  NULL,
  `domicilio`             VARCHAR(200) NULL,
  `distrito`              VARCHAR(120) NULL,
  `password_hash`         VARCHAR(255) NOT NULL,
  `debe_cambiar_password` TINYINT(1)   NOT NULL DEFAULT 1,
  `activo`                TINYINT(1)   NOT NULL DEFAULT 1,
  `ultimo_acceso`         DATETIME     NULL,
  `creado_por`            INT UNSIGNED NULL,
  `creado_en`             DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `actualizado_en`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_usuarios_dni` (`dni`),
  KEY `ix_usuarios_rol` (`rol`, `activo`),
  CONSTRAINT `fk_usuarios_creado_por` FOREIGN KEY (`creado_por`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Cuentas de estudiantes y administradores';

CREATE TABLE `categorias` (
  `id`       VARCHAR(40)  NOT NULL COMMENT 'Clave: admision, matricula, documentos…',
  `nombre`   VARCHAR(120) NOT NULL,
  `perfiles` JSON         NOT NULL COMMENT 'Perfiles a los que aplica',
  `orden`    SMALLINT     NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tramites` (
  `id`              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `codigo`          VARCHAR(20)   NOT NULL COMMENT 'Código TUPA (o M… si solo está en el MPA). No cambia.',
  `nombre`          VARCHAR(255)  NOT NULL,
  `categoria_id`    VARCHAR(40)   NOT NULL,
  `porcentaje_uit`  DECIMAL(9,3)  NOT NULL DEFAULT 0,
  `costo`           DECIMAL(10,2) NULL     COMMENT 'Monto en soles; NULL cuando el costo es un texto',
  `costo_texto`     VARCHAR(120)  NULL     COMMENT 'Ej.: Según MINEDU',
  `plazo_dias`      SMALLINT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Días hábiles',
  `inicio`          VARCHAR(80)   NOT NULL COMMENT 'Ventanilla donde empieza: Caja, Mesa de partes…',
  `resuelve`        VARCHAR(160)  NOT NULL,
  `solo_mpa`        TINYINT(1)    NOT NULL DEFAULT 0,
  `activo`          TINYINT(1)    NOT NULL DEFAULT 1,
  `orden`           INT           NOT NULL DEFAULT 0,
  `creado_por`      INT UNSIGNED  NULL,
  `actualizado_por` INT UNSIGNED  NULL,
  `creado_en`       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `actualizado_en`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tramites_codigo` (`codigo`),
  KEY `ix_tramites_categoria` (`categoria_id`),
  KEY `ix_tramites_activo` (`activo`, `orden`),
  CONSTRAINT `fk_tramites_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `categorias` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_tramites_creado_por` FOREIGN KEY (`creado_por`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_tramites_actualizado_por` FOREIGN KEY (`actualizado_por`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Trámites del TUPA 2026 y procesos solo del MPA';

CREATE TABLE `tramite_requisitos` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tramite_id`  INT UNSIGNED NOT NULL,
  `orden`       SMALLINT     NOT NULL DEFAULT 0,
  `descripcion` VARCHAR(500) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_requisitos_tramite` (`tramite_id`, `orden`),
  CONSTRAINT `fk_requisitos_tramite` FOREIGN KEY (`tramite_id`) REFERENCES `tramites` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `mpa_procesos` (
  `id`          VARCHAR(20)   NOT NULL COMMENT 'Identificador del proceso en el MPA: 1a, 1b-A…',
  `nombre`      VARCHAR(255)  NOT NULL,
  `pagina`      SMALLINT      NULL     COMMENT 'Página del Manual de Procesos Académicos',
  `descripcion` TEXT          NULL,
  `nota`        TEXT          NULL     COMMENT 'Diferencias con el TUPA',
  `costo`       DECIMAL(10,2) NULL,
  `costo_texto` VARCHAR(120)  NULL,
  `plazo_dias`  SMALLINT UNSIGNED NULL,
  `requisitos`  JSON          NOT NULL,
  `pasos`       JSON          NOT NULL COMMENT '[[responsable, acción], …]',
  `orden`       SMALLINT      NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Manual de Procesos Académicos 2025–2031';

CREATE TABLE `mpa_proceso_tramite` (
  `proceso_id`     VARCHAR(20) NOT NULL,
  `tramite_codigo` VARCHAR(20) NOT NULL,
  PRIMARY KEY (`proceso_id`, `tramite_codigo`),
  KEY `ix_mpt_tramite` (`tramite_codigo`),
  CONSTRAINT `fk_mpt_proceso` FOREIGN KEY (`proceso_id`) REFERENCES `mpa_procesos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mpt_tramite` FOREIGN KEY (`tramite_codigo`) REFERENCES `tramites` (`codigo`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `configuracion` (
  `clave`           VARCHAR(60)  NOT NULL,
  `valor`           JSON         NOT NULL,
  `actualizado_por` INT UNSIGNED NULL,
  `actualizado_en`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`clave`),
  CONSTRAINT `fk_config_usuario` FOREIGN KEY (`actualizado_por`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='UIT, perfiles, programas, rutas, glosario, buscador';

CREATE TABLE `sesiones` (
  `id`         CHAR(32)     NOT NULL COMMENT 'jti del JWT',
  `usuario_id` INT UNSIGNED NOT NULL,
  `creada_en`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expira_en`  DATETIME     NOT NULL,
  `revocada`   TINYINT(1)   NOT NULL DEFAULT 0,
  `ip`         VARCHAR(45)  NULL,
  `user_agent` VARCHAR(255) NULL,
  PRIMARY KEY (`id`),
  KEY `ix_sesiones_usuario` (`usuario_id`, `revocada`),
  CONSTRAINT `fk_sesiones_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `intentos_login` (
  `id`        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `dni`       VARCHAR(20) NOT NULL,
  `ip`        VARCHAR(45) NOT NULL,
  `exitoso`   TINYINT(1)  NOT NULL DEFAULT 0,
  `creado_en` DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_intentos_dni` (`dni`, `creado_en`),
  KEY `ix_intentos_ip` (`ip`, `creado_en`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `registros` (
  `id`                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id`          INT UNSIGNED NOT NULL,
  `tramite_id`          INT UNSIGNED NOT NULL,
  `estado`              ENUM('por_iniciar','requisitos_listos','pagado','presentado','en_evaluacion','observado','finalizado','cancelado') NOT NULL DEFAULT 'por_iniciar',
  `requisitos_marcados` JSON         NOT NULL COMMENT 'Textos de los requisitos que el estudiante ya tiene',
  `nro_recibo`          VARCHAR(40)  NULL,
  `nro_expediente`      VARCHAR(40)  NULL,
  `fecha_presentacion`  DATE         NULL,
  `notas`               TEXT         NULL COMMENT 'Notas del estudiante',
  `observacion`         TEXT         NULL COMMENT 'Observación de la oficina',
  `creado_en`           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `actualizado_en`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_registro_usuario_tramite` (`usuario_id`, `tramite_id`),
  KEY `ix_registros_estado` (`estado`),
  KEY `ix_registros_tramite` (`tramite_id`),
  CONSTRAINT `fk_registros_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_registros_tramite` FOREIGN KEY (`tramite_id`) REFERENCES `tramites` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Mis trámites: lista, checklist y estado de cada estudiante';

CREATE TABLE `registro_historial` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `registro_id`     INT UNSIGNED NOT NULL,
  `estado_anterior` VARCHAR(20)  NULL,
  `estado_nuevo`    VARCHAR(20)  NOT NULL,
  `comentario`      TEXT         NULL,
  `usuario_id`      INT UNSIGNED NULL COMMENT 'Quién hizo el cambio',
  `creado_en`       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_historial_registro` (`registro_id`, `creado_en`),
  CONSTRAINT `fk_historial_registro` FOREIGN KEY (`registro_id`) REFERENCES `registros` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_historial_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `auditoria` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` INT UNSIGNED NULL,
  `accion`     VARCHAR(40)  NOT NULL COMMENT 'crear, editar, eliminar, login, …',
  `entidad`    VARCHAR(40)  NOT NULL,
  `entidad_id` VARCHAR(40)  NULL,
  `detalle`    JSON         NULL,
  `ip`         VARCHAR(45)  NULL,
  `creado_en`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_auditoria_fecha` (`creado_en`),
  KEY `ix_auditoria_entidad` (`entidad`, `entidad_id`),
  CONSTRAINT `fk_auditoria_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SQL;
$o($ddl);
$o();

// ---------------------------------------------------------------------
// Usuarios de prueba
// ---------------------------------------------------------------------
$o('-- ---------------------------------------------------------------------');
$o('-- Usuarios de prueba');
$o('-- ---------------------------------------------------------------------');
$hashAdmin = password_hash('Admin2026', PASSWORD_BCRYPT, ['cost' => 12]);
$hashEst   = password_hash('Estudiante2026', PASSWORD_BCRYPT, ['cost' => 12]);
$o('INSERT INTO `usuarios` (`id`,`dni`,`nombres`,`apellidos`,`rol`,`email`,`celular`,`condicion`,`programa`,`semestre`,`codigo_estudiante`,`domicilio`,`distrito`,`password_hash`,`debe_cambiar_password`,`activo`) VALUES');
$o('  (1, ' . implode(', ', array_map('q', ['10000001', 'Administrador', 'De Prueba', 'administrador', 'admin.prueba@example.com', '900000001', 'Otro', null, null, null, null, null, $hashAdmin])) . ', 0, 1),');
$o('  (2, ' . implode(', ', array_map('q', ['70000001', 'Estudiante', 'De Prueba', 'estudiante', 'estudiante.prueba@example.com', '900000002', 'Estudiante', 'Administración de Redes y Comunicaciones', 'III', 'E2026-001', 'Jr. Ejemplo 123', 'Ayacucho, Huamanga', $hashEst])) . ', 0, 1);');
$o();

// ---------------------------------------------------------------------
// Categorías
// ---------------------------------------------------------------------
$o('-- Categorías (configuracion.json)');
$filas = [];
$i = 0;
foreach ($config['categorias'] as $id => $c) {
    $filas[] = '  (' . q($id) . ', ' . q($c['nombre']) . ', ' . j($c['perfiles']) . ', ' . ($i++) . ')';
}
$o('INSERT INTO `categorias` (`id`,`nombre`,`perfiles`,`orden`) VALUES');
$o(implode(",\n", $filas) . ';');
$o();

// ---------------------------------------------------------------------
// Trámites del TUPA + procesos solo MPA
// ---------------------------------------------------------------------
$tramites = [];
foreach ($tramitesJson['tramites'] as $t) {
    $tramites[] = [
        'codigo' => $t['codigo'], 'nombre' => $t['nombre'], 'categoria' => $t['categoria'],
        'pct' => $t['porcentajeUIT'] ?? 0, 'costo' => $t['costo'], 'plazo' => $t['plazoDias'],
        'inicio' => $t['inicio'], 'resuelve' => $t['resuelve'], 'requisitos' => $t['requisitos'], 'soloMpa' => 0,
    ];
}
foreach ($mpa['procesos'] as $p) {
    if (empty($p['tramite'])) {
        continue;
    }
    $tr = $p['tramite'];
    if (!isset($config['categorias'][$tr['categoria']])) {
        // La versión 1 descarta los trámites cuya categoría no existe; aquí se crea la categoría para no perderlos.
        $config['categorias'][$tr['categoria']] = null;
    }
    $tramites[] = [
        'codigo' => $tr['codigo'], 'nombre' => $tr['nombre'], 'categoria' => $tr['categoria'],
        'pct' => 0, 'costo' => $p['costo'], 'plazo' => $p['plazoDias'],
        'inicio' => $tr['inicio'], 'resuelve' => $tr['resuelve'], 'requisitos' => $p['requisitos'], 'soloMpa' => 1,
    ];
}
$faltantes = array_keys(array_filter($config['categorias'], static fn ($c) => $c === null));
if ($faltantes) {
    fwrite(STDERR, 'Aviso: categorías usadas por procesos MPA que no están en configuracion.json: ' . implode(', ', $faltantes) . "\n");
    $o('-- Categorías que usan procesos solo-MPA y no figuran en configuracion.json (la guía v1 no las mostraba)');
    foreach ($faltantes as $k => $f) {
        $o('INSERT INTO `categorias` (`id`,`nombre`,`perfiles`,`orden`) VALUES (' . q($f) . ', ' . q(ucfirst($f)) . ", '[\"estudiante\"]', " . (100 + $k) . ');');
    }
    $o();
}

$o('-- Trámites (' . count($tramites) . ': TUPA 2026 + procesos solo MPA)');
$o('INSERT INTO `tramites` (`id`,`codigo`,`nombre`,`categoria_id`,`porcentaje_uit`,`costo`,`costo_texto`,`plazo_dias`,`inicio`,`resuelve`,`solo_mpa`,`activo`,`orden`) VALUES');
$filas = [];
foreach ($tramites as $n => $t) {
    $esNumero = is_int($t['costo']) || is_float($t['costo']);
    $filas[] = '  (' . implode(', ', [
        $n + 1, q($t['codigo']), q($t['nombre']), q($t['categoria']), q((float) $t['pct']),
        $esNumero ? q($t['costo']) : 'NULL', $esNumero ? 'NULL' : q($t['costo']),
        q((int) $t['plazo']), q($t['inicio']), q($t['resuelve']), $t['soloMpa'], 1, $n + 1,
    ]) . ')';
}
$o(implode(",\n", $filas) . ';');
$o();

$o('-- Requisitos de cada trámite (en orden)');
$filas = [];
foreach ($tramites as $n => $t) {
    foreach ($t['requisitos'] as $k => $r) {
        $filas[] = '  (' . ($n + 1) . ', ' . ($k + 1) . ', ' . q($r) . ')';
    }
}
foreach (array_chunk($filas, 200) as $bloque) {
    $o('INSERT INTO `tramite_requisitos` (`tramite_id`,`orden`,`descripcion`) VALUES');
    $o(implode(",\n", $bloque) . ';');
}
$o();

// ---------------------------------------------------------------------
// Procesos del MPA
// ---------------------------------------------------------------------
$codigos = array_column($tramites, 'codigo');
$o('-- Procesos del Manual de Procesos Académicos (' . count($mpa['procesos']) . ')');
$o('INSERT INTO `mpa_procesos` (`id`,`nombre`,`pagina`,`descripcion`,`nota`,`costo`,`costo_texto`,`plazo_dias`,`requisitos`,`pasos`,`orden`) VALUES');
$filas = [];
$vinculos = [];
foreach ($mpa['procesos'] as $n => $p) {
    $esNumero = is_int($p['costo'] ?? null) || is_float($p['costo'] ?? null);
    $filas[] = '  (' . implode(', ', [
        q($p['id']), q($p['nombre']), q($p['pagina'] ?? null), q($p['descripcion'] ?? null), q($p['nota'] ?? null),
        $esNumero ? q($p['costo']) : 'NULL', (!$esNumero && isset($p['costo'])) ? q($p['costo']) : 'NULL',
        q($p['plazoDias'] ?? null), j($p['requisitos'] ?? []), j($p['pasos'] ?? []), $n + 1,
    ]) . ')';
    $vinc = !empty($p['tramite']) ? [$p['tramite']['codigo']] : ($p['tupa'] ?? []);
    foreach ($vinc as $c) {
        if (in_array($c, $codigos, true)) {
            $vinculos[$p['id'] . '|' . $c] = '  (' . q($p['id']) . ', ' . q($c) . ')';
        } else {
            fwrite(STDERR, "Aviso: el proceso MPA {$p['id']} apunta al código $c, que no existe\n");
        }
    }
}
$o(implode(",\n", $filas) . ';');
$o();
$o('INSERT INTO `mpa_proceso_tramite` (`proceso_id`,`tramite_codigo`) VALUES');
$o(implode(",\n", array_values($vinculos)) . ';');
$o();

// ---------------------------------------------------------------------
// Configuración de la guía
// ---------------------------------------------------------------------
$o('-- Configuración de la guía (perfiles, programas, rutas, glosario, buscador, UIT)');
$claves = [
    'uit'        => $tramitesJson['uit'],
    'fuente'     => $tramitesJson['fuente'] ?? 'TUPA 2026',
    'perfiles'   => $config['perfiles'],
    'programas'  => $config['programas'],
    'semestres'  => $config['semestres'],
    'rutas'      => $rutas['rutas'],
    'glosario'   => $glosario['terminos'],
    'buscador'   => $buscador,
    'mpa'        => ['fuente' => $mpa['fuente'], 'nota' => $mpa['nota'] ?? null, 'modalidadPago' => $mpa['modalidadPago'] ?? null],
];
$filas = [];
foreach ($claves as $k => $v) {
    $filas[] = '  (' . q($k) . ', ' . j($v) . ')';
}
$o('INSERT INTO `configuracion` (`clave`,`valor`) VALUES');
$o(implode(",\n", $filas) . ';');
$o();

// ---------------------------------------------------------------------
// Registro de ejemplo para el estudiante de prueba
// ---------------------------------------------------------------------
$o('-- Un registro de ejemplo para que "Mis trámites" del estudiante de prueba no esté vacío');
$o("INSERT INTO `registros` (`usuario_id`,`tramite_id`,`estado`,`requisitos_marcados`,`nro_recibo`)");
$o("  SELECT 2, `id`, 'pagado', '[\"FUT\"]', '001-000123' FROM `tramites` WHERE `codigo` = '5.4';");
$o("INSERT INTO `registro_historial` (`registro_id`,`estado_anterior`,`estado_nuevo`,`usuario_id`)");
$o("  SELECT `id`, NULL, 'por_iniciar', 2 FROM `registros` WHERE `usuario_id` = 2;");
$o("INSERT INTO `registro_historial` (`registro_id`,`estado_anterior`,`estado_nuevo`,`usuario_id`)");
$o("  SELECT `id`, 'por_iniciar', 'pagado', 2 FROM `registros` WHERE `usuario_id` = 2;");
$o();
$o('-- Fin del script');

echo implode("\n", $out), "\n";
