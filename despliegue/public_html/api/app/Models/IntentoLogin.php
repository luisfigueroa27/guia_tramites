<?php
declare(strict_types=1);

namespace App\Models;

/**
 * Límite de intentos de inicio de sesión (RF-10).
 * 5 fallos para un mismo DNI o 30 desde una misma IP en 15 minutos.
 * El límite por IP es más alto porque los laboratorios del instituto comparten una IP pública.
 */
final class IntentoLogin extends Model
{
    public const VENTANA_MIN = 15;
    public const MAX_POR_DNI = 5;
    public const MAX_POR_IP = 30;

    public static function bloqueado(string $dni, string $ip): bool
    {
        $v = self::VENTANA_MIN;
        $porDni = (int) self::valor(
            "SELECT COUNT(*) FROM intentos_login WHERE dni = ? AND exitoso = 0 AND creado_en > NOW() - INTERVAL $v MINUTE
               AND creado_en > COALESCE((SELECT MAX(creado_en) FROM intentos_login WHERE dni = ? AND exitoso = 1), '1970-01-01')",
            [$dni, $dni]
        );
        $porIp = (int) self::valor("SELECT COUNT(*) FROM intentos_login WHERE ip = ? AND exitoso = 0 AND creado_en > NOW() - INTERVAL $v MINUTE", [$ip]);
        return $porDni >= self::MAX_POR_DNI || $porIp >= self::MAX_POR_IP;
    }

    public static function registrar(string $dni, string $ip, bool $exitoso): void
    {
        self::ejecutar('INSERT INTO intentos_login (dni, ip, exitoso) VALUES (?, ?, ?)', [substr($dni, 0, 20), $ip, $exitoso ? 1 : 0]);
        if (random_int(1, 100) === 1) {
            self::ejecutar('DELETE FROM intentos_login WHERE creado_en < NOW() - INTERVAL 30 DAY');
        }
    }
}
