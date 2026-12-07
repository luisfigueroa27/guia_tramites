<?php
/**
 * Arranque de la API: autoload, configuración, zona horaria y manejo de errores.
 * No usa Composer para poder subirse tal cual a un hosting cPanel.
 */
declare(strict_types=1);

define('APP_ROOT', dirname(__DIR__));

spl_autoload_register(static function (string $clase): void {
    if (strncmp($clase, 'App\\', 4) !== 0) {
        return;
    }
    $archivo = APP_ROOT . '/app/' . str_replace('\\', '/', substr($clase, 4)) . '.php';
    if (is_file($archivo)) {
        require $archivo;
    }
});

use App\Core\Config;
use App\Core\HttpException;
use App\Core\Response;

Config::cargar(getenv('GUIA_CONFIG') ?: APP_ROOT . '/config/config.php');
date_default_timezone_set((string) Config::get('zona_horaria', 'America/Lima'));

set_exception_handler(static function (Throwable $e): void {
    if ($e instanceof HttpException) {
        Response::json(['error' => $e->getMessage()] + $e->extra, $e->status);
        return;
    }
    error_log('[guia-api] ' . $e::class . ': ' . $e->getMessage() . ' en ' . $e->getFile() . ':' . $e->getLine());
    $cuerpo = ['error' => 'Ocurrió un error inesperado. Intenta de nuevo en unos minutos.'];
    if (Config::get('depurar')) {
        $cuerpo['detalle'] = $e->getMessage();
        $cuerpo['lugar'] = basename($e->getFile()) . ':' . $e->getLine();
    }
    Response::json($cuerpo, 500);
});

set_error_handler(static function (int $nivel, string $mensaje, string $archivo, int $linea): bool {
    if (!(error_reporting() & $nivel)) {
        return false;
    }
    throw new ErrorException($mensaje, 0, $nivel, $archivo, $linea);
});
