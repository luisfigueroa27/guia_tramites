<?php
declare(strict_types=1);

namespace App\Core;

/** Petición HTTP entrante, ya normalizada. */
final class Request
{
    public readonly string $metodo;
    public readonly string $ruta;
    private ?array $cuerpo = null;

    public function __construct()
    {
        $this->metodo = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
        $this->ruta = self::rutaRelativa();
    }

    /**
     * Ruta sin el prefijo donde está instalada la API.
     * Ej.: /api/admin/tramites/3  →  /admin/tramites/3
     */
    private static function rutaRelativa(): string
    {
        $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
        $uri = rawurldecode($uri);
        // Carpeta pública del front controller (p. ej. /api/public) y carpeta de instalación (p. ej. /api)
        $script = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? ''));
        foreach ([$script, dirname($script)] as $base) {
            if ($base !== '/' && $base !== '.' && $base !== '' && str_starts_with($uri, $base . '/')) {
                $uri = substr($uri, strlen($base));
                break;
            }
        }
        // En desarrollo (php -S) la API se sirve sin prefijo, pero el proxy de Vite envía /api/...
        if (str_starts_with($uri, '/api/')) {
            $uri = substr($uri, 4);
        }
        $uri = '/' . trim($uri, '/');
        return $uri;
    }

    public function query(string $clave, mixed $porDefecto = null): mixed
    {
        $v = $_GET[$clave] ?? $porDefecto;
        return is_string($v) ? trim($v) : $v;
    }

    public function entero(string $clave, int $porDefecto, int $min = 1, int $max = PHP_INT_MAX): int
    {
        $v = filter_var($this->query($clave), FILTER_VALIDATE_INT);
        return $v === false ? $porDefecto : max($min, min($max, $v));
    }

    /** Cuerpo JSON como arreglo. Lanza 400 si no es JSON válido. */
    public function json(): array
    {
        if ($this->cuerpo === null) {
            $crudo = file_get_contents('php://input') ?: '';
            if (trim($crudo) === '') {
                $this->cuerpo = [];
            } else {
                $datos = json_decode($crudo, true);
                if (!is_array($datos)) {
                    throw new HttpException(400, 'El cuerpo de la petición no es JSON válido.');
                }
                $this->cuerpo = $datos;
            }
        }
        return $this->cuerpo;
    }

    public function header(string $nombre): ?string
    {
        $clave = 'HTTP_' . strtoupper(str_replace('-', '_', $nombre));
        return $_SERVER[$clave] ?? null;
    }

    public function cookie(string $nombre): ?string
    {
        return $_COOKIE[$nombre] ?? null;
    }

    public function ip(): string
    {
        return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
    }

    public function userAgent(): string
    {
        return substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255);
    }
}
