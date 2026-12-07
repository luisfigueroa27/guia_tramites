<?php
declare(strict_types=1);

namespace App\Core;

/** Envía respuestas JSON con cabeceras de seguridad. */
final class Response
{
    public static function cabecerasSeguridad(): void
    {
        if (headers_sent()) {
            return;
        }
        header('X-Content-Type-Options: nosniff');
        header('Referrer-Policy: same-origin');
        header('X-Frame-Options: DENY');
        header('Cache-Control: no-store');
    }

    public static function json(mixed $datos, int $estado = 200): void
    {
        if (!headers_sent()) {
            http_response_code($estado);
            self::cabecerasSeguridad();
            header('Content-Type: application/json; charset=utf-8');
        }
        echo json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
    }

    public static function vacio(int $estado = 204): void
    {
        http_response_code($estado);
        self::cabecerasSeguridad();
    }
}
