<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\Request;
use App\Core\Response;
use App\Models\Auditoria;

/** Utilidades comunes de los controladores. */
abstract class Controller
{
    protected function ok(mixed $datos, int $estado = 200): void
    {
        Response::json($datos, $estado);
    }

    protected function sinContenido(): void
    {
        Response::vacio();
    }

    /** Usuario autenticado (la ruta ya pasó por el middleware). */
    protected function usuarioActual(Request $req): array
    {
        return Auth::requerir($req, null, true);
    }

    protected function paginacion(Request $req, int $porDefecto = 20): array
    {
        return [$req->entero('pagina', 1, 1, 100000), $req->entero('porPagina', $porDefecto, 1, 100)];
    }

    protected function auditar(Request $req, string $accion, string $entidad, string|int|null $id, ?array $detalle = null): void
    {
        $u = Auth::usuario($req);
        Auditoria::registrar($u ? (int) $u['id'] : null, $accion, $entidad, $id, $detalle, $req->ip());
    }

    /** Solo los campos de $permitidos que vinieron en $datos. */
    protected function solo(array $datos, array $permitidos): array
    {
        return array_intersect_key($datos, array_flip($permitidos));
    }
}
