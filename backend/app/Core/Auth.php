<?php
declare(strict_types=1);

namespace App\Core;

use App\Models\Sesion;
use App\Models\Usuario;

/**
 * Sesión del usuario: emite el JWT en una cookie HttpOnly, la valida en cada petición
 * y comprueba rol, cuenta activa y sesión no revocada.
 */
final class Auth
{
    private static ?array $usuario = null;
    private static ?array $carga = null;
    private static bool $resuelto = false;

    private static function secreto(): string
    {
        $s = (string) Config::get('jwt_secreto', '');
        if (strlen($s) < 32 || str_starts_with($s, 'CAMBIAR')) {
            throw new \RuntimeException('Configura jwt_secreto en config/config.php (mínimo 32 caracteres).');
        }
        return $s;
    }

    private static function nombreCookie(): string
    {
        return (string) Config::get('cookie_nombre', 'guia_token');
    }

    private static function enviarCookie(string $valor, int $expira): void
    {
        setcookie(self::nombreCookie(), $valor, [
            'expires'  => $expira,
            'path'     => '/',
            'secure'   => (bool) Config::get('cookie_segura', true),
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
    }

    /** Crea la sesión en la base, firma el JWT y lo envía en la cookie. */
    public static function iniciarSesion(array $usuario, Request $req): void
    {
        $horas = max(1, (int) Config::get('sesion_horas', 8));
        $expira = time() + $horas * 3600;
        $jti = bin2hex(random_bytes(16));
        Sesion::crear($jti, (int) $usuario['id'], $expira, $req->ip(), $req->userAgent());
        $token = Jwt::firmar([
            'sub' => (int) $usuario['id'],
            'rol' => $usuario['rol'],
            'jti' => $jti,
            'iat' => time(),
            'exp' => $expira,
        ], self::secreto());
        self::enviarCookie($token, $expira);
        self::$usuario = $usuario;
        self::$carga = ['jti' => $jti];
        self::$resuelto = true;
    }

    public static function cerrarSesion(Request $req): void
    {
        self::resolver($req);
        if (self::$carga) {
            Sesion::revocar(self::$carga['jti']);
        }
        self::enviarCookie('', time() - 3600);
        self::$usuario = null;
        self::$carga = null;
    }

    /** Usuario de la petición actual o null. */
    public static function usuario(Request $req): ?array
    {
        self::resolver($req);
        return self::$usuario;
    }

    private static function resolver(Request $req): void
    {
        if (self::$resuelto) {
            return;
        }
        self::$resuelto = true;
        $token = $req->cookie(self::nombreCookie());
        if (!$token) {
            return;
        }
        $carga = Jwt::verificar($token, self::secreto());
        if (!$carga || !Sesion::activa((string) ($carga['jti'] ?? ''))) {
            return;
        }
        $u = Usuario::buscar((int) $carga['sub']);
        if (!$u || !(int) $u['activo']) {
            return;
        }
        self::$usuario = $u;
        self::$carga = $carga;
    }

    /**
     * Exige sesión (y rol, si se indica). Mientras la contraseña sea temporal
     * solo se permiten las rutas marcadas con permiteCambioPendiente.
     */
    public static function requerir(Request $req, ?string $rol = null, bool $permiteCambioPendiente = false): array
    {
        $u = self::usuario($req);
        if (!$u) {
            throw HttpException::noAutenticado();
        }
        if ((int) $u['debe_cambiar_password'] && !$permiteCambioPendiente) {
            throw HttpException::prohibido('Debes cambiar tu contraseña temporal antes de continuar.', ['codigo' => 'DEBE_CAMBIAR_PASSWORD']);
        }
        if ($rol !== null && $u['rol'] !== $rol) {
            throw HttpException::prohibido();
        }
        return $u;
    }

    /** jti de la sesión actual (para no revocarla al cerrar las demás). */
    public static function jti(Request $req): ?string
    {
        self::resolver($req);
        return self::$carga['jti'] ?? null;
    }

    /** Id del usuario autenticado (llamar solo en rutas protegidas). */
    public static function id(Request $req): int
    {
        return (int) self::requerir($req, null, true)['id'];
    }

    public static function exigirCabeceraAntiCsrf(Request $req): void
    {
        if ($req->header('X-Requested-With') !== 'XMLHttpRequest') {
            throw HttpException::prohibido('Petición rechazada: falta la cabecera de seguridad.');
        }
    }

    /** Solo para las pruebas automáticas (varias peticiones en el mismo proceso). */
    public static function reiniciar(): void
    {
        self::$usuario = null;
        self::$carga = null;
        self::$resuelto = false;
    }
}
