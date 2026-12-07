<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database;
use App\Core\HttpException;

/** Cuentas de estudiantes y administradores. */
final class Usuario extends Model
{
    public const ROLES = ['estudiante', 'administrador'];
    public const CONDICIONES = ['Estudiante', 'Egresado', 'Postulante', 'Otro'];

    /** Campos que el propio usuario puede editar en su perfil (datos del FUT). */
    public const CAMPOS_PERFIL = [
        'email' => 'email', 'celular' => 'celular', 'condicion' => 'condicion', 'programa' => 'programa',
        'semestre' => 'semestre', 'codigoEstudiante' => 'codigo_estudiante', 'domicilio' => 'domicilio', 'distrito' => 'distrito',
    ];

    public static function buscar(int $id): ?array
    {
        return self::uno('SELECT * FROM usuarios WHERE id = ?', [$id]);
    }

    public static function porDni(string $dni): ?array
    {
        return self::uno('SELECT * FROM usuarios WHERE dni = ?', [$dni]);
    }

    public static function listar(array $f, int $pagina, int $porPagina): array
    {
        $where = ['1=1'];
        $p = [];
        if (($f['q'] ?? '') !== '') {
            $where[] = "(dni LIKE ? OR CONCAT(nombres, ' ', apellidos) LIKE ? OR CONCAT(apellidos, ' ', nombres) LIKE ?)";
            array_push($p, self::like($f['q']), self::like($f['q']), self::like($f['q']));
        }
        if (in_array($f['rol'] ?? '', self::ROLES, true)) {
            $where[] = 'rol = ?';
            $p[] = $f['rol'];
        }
        if (isset($f['activo']) && $f['activo'] !== '') {
            $where[] = 'activo = ?';
            $p[] = (int) $f['activo'];
        }
        $w = implode(' AND ', $where);
        $total = (int) self::valor("SELECT COUNT(*) FROM usuarios WHERE $w", $p);
        [$lim, $off] = self::limites($pagina, $porPagina);
        $filas = self::todos("SELECT * FROM usuarios WHERE $w ORDER BY rol DESC, apellidos, nombres LIMIT $lim OFFSET $off", $p);
        return ['filas' => $filas, 'total' => $total];
    }

    private static function nulo(mixed $v): ?string
    {
        if ($v === null) {
            return null;
        }
        $v = trim((string) $v);
        return $v === '' ? null : $v;
    }

    public static function crear(array $d, int $creadoPor): int
    {
        if (self::porDni($d['dni'])) {
            throw HttpException::conflicto('Ya existe un usuario con ese DNI.', ['campos' => ['dni' => 'Ya existe un usuario con ese DNI.']]);
        }
        self::ejecutar(
            'INSERT INTO usuarios (dni, nombres, apellidos, rol, email, celular, condicion, programa, semestre, codigo_estudiante,
                                   domicilio, distrito, password_hash, debe_cambiar_password, activo, creado_por)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)',
            [
                $d['dni'], trim($d['nombres']), trim($d['apellidos']), $d['rol'],
                self::nulo($d['email'] ?? null), self::nulo($d['celular'] ?? null),
                $d['condicion'] ?? ($d['rol'] === 'administrador' ? 'Otro' : 'Estudiante'),
                self::nulo($d['programa'] ?? null), self::nulo($d['semestre'] ?? null), self::nulo($d['codigoEstudiante'] ?? null),
                self::nulo($d['domicilio'] ?? null), self::nulo($d['distrito'] ?? null),
                password_hash($d['password'], PASSWORD_BCRYPT, ['cost' => 12]), $creadoPor,
            ]
        );
        return self::ultimoId();
    }

    /**
     * Edición desde el panel. Impide dejar al sistema sin administradores activos (RF-26)
     * y revoca las sesiones si la cuenta se desactiva o cambia de rol.
     */
    public static function actualizarAdmin(int $id, array $d, int $actorId): void
    {
        $actual = self::buscar($id) ?? throw HttpException::noEncontrado('Usuario no encontrado.');
        $nuevoRol = $d['rol'] ?? $actual['rol'];
        $nuevoActivo = array_key_exists('activo', $d) ? (int) (bool) $d['activo'] : (int) $actual['activo'];

        $dejaDeSerAdminActivo = $actual['rol'] === 'administrador' && (int) $actual['activo'] === 1
            && ($nuevoRol !== 'administrador' || $nuevoActivo === 0);
        if ($dejaDeSerAdminActivo) {
            if ($id === $actorId) {
                throw HttpException::conflicto('No puedes desactivarte ni quitarte el rol de administrador a ti mismo.');
            }
            if (self::contarAdminsActivos($id) === 0) {
                throw HttpException::conflicto('Debe quedar al menos un administrador activo.');
            }
        }

        Database::transaccion(function () use ($id, $d, $actual, $nuevoRol, $nuevoActivo) {
            $c = [
                'nombres'   => trim($d['nombres'] ?? $actual['nombres']),
                'apellidos' => trim($d['apellidos'] ?? $actual['apellidos']),
                'rol'       => $nuevoRol,
                'activo'    => $nuevoActivo,
            ];
            foreach (self::CAMPOS_PERFIL as $api => $col) {
                if (array_key_exists($api, $d)) {
                    $c[$col] = self::nulo($d[$api]);
                }
            }
            if (array_key_exists('condicion', $c) && $c['condicion'] === null) {
                $c['condicion'] = 'Otro';
            }
            $set = implode(', ', array_map(static fn ($k) => "$k = ?", array_keys($c)));
            self::ejecutar("UPDATE usuarios SET $set WHERE id = ?", [...array_values($c), $id]);
            if ($nuevoActivo === 0 || $nuevoRol !== $actual['rol']) {
                Sesion::revocarDeUsuario($id);
            }
        });
    }

    /** Edición del propio perfil (solo datos del FUT). */
    public static function actualizarPerfil(int $id, array $d): void
    {
        $c = [];
        foreach (self::CAMPOS_PERFIL as $api => $col) {
            if (array_key_exists($api, $d)) {
                $c[$col] = self::nulo($d[$api]);
            }
        }
        if (array_key_exists('condicion', $c) && $c['condicion'] === null) {
            $c['condicion'] = 'Otro';
        }
        if (!$c) {
            return;
        }
        $set = implode(', ', array_map(static fn ($k) => "$k = ?", array_keys($c)));
        self::ejecutar("UPDATE usuarios SET $set WHERE id = ?", [...array_values($c), $id]);
    }

    public static function cambiarPassword(int $id, string $nueva, bool $temporal): void
    {
        self::ejecutar(
            'UPDATE usuarios SET password_hash = ?, debe_cambiar_password = ? WHERE id = ?',
            [password_hash($nueva, PASSWORD_BCRYPT, ['cost' => 12]), $temporal ? 1 : 0, $id]
        );
    }

    public static function registrarAcceso(int $id): void
    {
        self::ejecutar('UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = ?', [$id]);
    }

    public static function contarAdminsActivos(int $excluirId = 0): int
    {
        return (int) self::valor("SELECT COUNT(*) FROM usuarios WHERE rol = 'administrador' AND activo = 1 AND id <> ?", [$excluirId]);
    }

    public static function contarPorRol(): array
    {
        $res = ['estudiante' => 0, 'administrador' => 0];
        foreach (self::todos('SELECT rol, COUNT(*) n FROM usuarios WHERE activo = 1 GROUP BY rol') as $f) {
            $res[$f['rol']] = (int) $f['n'];
        }
        return $res;
    }
}
