<?php
declare(strict_types=1);

namespace App\Core;

/** JSON Web Token con HS256, sin dependencias. */
final class Jwt
{
    private static function b64(string $s): string
    {
        return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
    }

    private static function deB64(string $s): string|false
    {
        $rel = strlen($s) % 4;
        if ($rel) {
            $s .= str_repeat('=', 4 - $rel);
        }
        return base64_decode(strtr($s, '-_', '+/'), true);
    }

    public static function firmar(array $carga, string $secreto): string
    {
        $cabecera = self::b64(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
        $cuerpo = self::b64(json_encode($carga, JSON_UNESCAPED_UNICODE));
        $firma = self::b64(hash_hmac('sha256', "$cabecera.$cuerpo", $secreto, true));
        return "$cabecera.$cuerpo.$firma";
    }

    /** Devuelve la carga si la firma es válida y no venció; si no, null. */
    public static function verificar(string $token, string $secreto): ?array
    {
        $partes = explode('.', $token);
        if (count($partes) !== 3) {
            return null;
        }
        [$cabecera, $cuerpo, $firma] = $partes;
        $h = json_decode((string) self::deB64($cabecera), true);
        if (!is_array($h) || ($h['alg'] ?? '') !== 'HS256') {
            return null; // rechaza "alg": "none" y otros algoritmos
        }
        $esperada = self::b64(hash_hmac('sha256', "$cabecera.$cuerpo", $secreto, true));
        if (!hash_equals($esperada, $firma)) {
            return null;
        }
        $carga = json_decode((string) self::deB64($cuerpo), true);
        if (!is_array($carga) || !isset($carga['exp']) || $carga['exp'] < time()) {
            return null;
        }
        return $carga;
    }
}
