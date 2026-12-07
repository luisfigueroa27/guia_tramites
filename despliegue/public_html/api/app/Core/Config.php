<?php
declare(strict_types=1);

namespace App\Core;

/** Lee config/config.php una sola vez y entrega sus valores con notación de puntos: Config::get('db.nombre'). */
final class Config
{
    private static array $valores = [];

    public static function cargar(string $ruta): void
    {
        if (!is_file($ruta)) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['error' => 'Falta config/config.php. Copia config.example.php y completa los datos de la base.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        self::$valores = require $ruta;
    }

    public static function get(string $clave, mixed $porDefecto = null): mixed
    {
        $valor = self::$valores;
        foreach (explode('.', $clave) as $parte) {
            if (!is_array($valor) || !array_key_exists($parte, $valor)) {
                return $porDefecto;
            }
            $valor = $valor[$parte];
        }
        return $valor;
    }
}
