<?php
declare(strict_types=1);

namespace App\Core;

/**
 * Enrutador mínimo. Cada ruta indica su controlador y qué exige:
 *   $r->get('/admin/tramites/{id}', [TramiteController::class, 'ver'], ['rol' => 'administrador']);
 * Opciones: 'auth' => true (sesión), 'rol' => 'administrador', 'permiteCambioPendiente' => true.
 */
final class Router
{
    private array $rutas = [];

    public function get(string $p, array $h, array $o = []): void    { $this->agregar('GET', $p, $h, $o); }
    public function post(string $p, array $h, array $o = []): void   { $this->agregar('POST', $p, $h, $o); }
    public function put(string $p, array $h, array $o = []): void    { $this->agregar('PUT', $p, $h, $o); }
    public function patch(string $p, array $h, array $o = []): void  { $this->agregar('PATCH', $p, $h, $o); }
    public function delete(string $p, array $h, array $o = []): void { $this->agregar('DELETE', $p, $h, $o); }

    private function agregar(string $metodo, string $patron, array $handler, array $opciones): void
    {
        $regex = '#^' . preg_replace('#\{([a-zA-Z]+)\}#', '(?P<$1>[^/]+)', rtrim($patron, '/') ?: '/') . '$#';
        $this->rutas[] = compact('metodo', 'regex', 'handler', 'opciones');
    }

    public function despachar(Request $req): void
    {
        $metodosPermitidos = [];
        foreach ($this->rutas as $ruta) {
            if (!preg_match($ruta['regex'], $req->ruta, $m)) {
                continue;
            }
            if ($ruta['metodo'] !== $req->metodo) {
                $metodosPermitidos[] = $ruta['metodo'];
                continue;
            }
            $params = array_filter($m, 'is_string', ARRAY_FILTER_USE_KEY);
            $this->aplicarMiddleware($req, $ruta['opciones']);
            [$clase, $accion] = $ruta['handler'];
            (new $clase())->$accion($req, $params);
            return;
        }
        if ($metodosPermitidos) {
            header('Allow: ' . implode(', ', array_unique($metodosPermitidos)));
            throw new HttpException(405, 'Método no permitido.');
        }
        throw HttpException::noEncontrado('Ruta no encontrada.');
    }

    private function aplicarMiddleware(Request $req, array $o): void
    {
        // Defensa CSRF: toda escritura debe venir del frontend (cabecera que un formulario externo no puede poner)
        if (!in_array($req->metodo, ['GET', 'HEAD', 'OPTIONS'], true)) {
            Auth::exigirCabeceraAntiCsrf($req);
        }
        if (!empty($o['auth']) || !empty($o['rol'])) {
            Auth::requerir($req, $o['rol'] ?? null, !empty($o['permiteCambioPendiente']));
        }
    }
}
