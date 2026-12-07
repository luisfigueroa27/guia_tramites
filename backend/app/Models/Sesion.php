<?php
declare(strict_types=1);

namespace App\Models;

/** Sesiones emitidas (jti del JWT). Permiten cerrar sesión de verdad y revocar accesos. */
final class Sesion extends Model
{
    public static function crear(string $jti, int $usuarioId, int $expira, string $ip, string $agente): void
    {
        self::ejecutar(
            'INSERT INTO sesiones (id, usuario_id, expira_en, ip, user_agent) VALUES (?, ?, FROM_UNIXTIME(?), ?, ?)',
            [$jti, $usuarioId, $expira, $ip, $agente]
        );
        // Limpieza ocasional de sesiones vencidas
        if (random_int(1, 50) === 1) {
            self::ejecutar('DELETE FROM sesiones WHERE expira_en < NOW() - INTERVAL 7 DAY');
        }
    }

    public static function activa(string $jti): bool
    {
        if (!preg_match('/^[a-f0-9]{32}$/', $jti)) {
            return false;
        }
        return (bool) self::valor('SELECT 1 FROM sesiones WHERE id = ? AND revocada = 0 AND expira_en > NOW()', [$jti]);
    }

    public static function revocar(string $jti): void
    {
        self::ejecutar('UPDATE sesiones SET revocada = 1 WHERE id = ?', [$jti]);
    }

    public static function revocarDeUsuario(int $usuarioId, ?string $exceptoJti = null): void
    {
        self::ejecutar('UPDATE sesiones SET revocada = 1 WHERE usuario_id = ? AND id <> ?', [$usuarioId, $exceptoJti ?? '']);
    }
}
