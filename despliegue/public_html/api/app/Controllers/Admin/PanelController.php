<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Controllers\Controller;
use App\Core\Request;
use App\Models\Auditoria;
use App\Models\Configuracion;
use App\Models\Registro;
use App\Models\Tramite;
use App\Models\Usuario;
use App\Views\PaginaView;

/** Indicadores del panel y auditoría (RF-28, RF-29). */
final class PanelController extends Controller
{
    /** GET /admin/resumen */
    public function resumen(Request $req, array $p): void
    {
        $t = Tramite::contarPorActivo();
        $u = Usuario::contarPorRol();
        $this->ok([
            'tramitesActivos'    => $t['1'],
            'tramitesInactivos'  => $t['0'],
            'estudiantes'        => $u['estudiante'],
            'administradores'    => $u['administrador'],
            'registrosPorEstado' => Registro::contarPorEstado(),
            'uit'                => Configuracion::obtener('uit'),
        ]);
    }

    /** GET /admin/auditoria */
    public function auditoria(Request $req, array $p): void
    {
        [$pagina, $porPagina] = $this->paginacion($req, 30);
        $this->ok(PaginaView::de(Auditoria::listar($pagina, $porPagina, ['entidad' => $req->query('entidad', '')]), static fn ($a) => [
            'id'        => (int) $a['id'],
            'usuario'   => $a['usuario_id'] ? ['id' => (int) $a['usuario_id'], 'dni' => $a['dni'], 'nombre' => trim($a['nombres'] . ' ' . $a['apellidos'])] : null,
            'accion'    => $a['accion'],
            'entidad'   => $a['entidad'],
            'entidadId' => $a['entidad_id'],
            'detalle'   => $a['detalle'] ? json_decode((string) $a['detalle'], true) : null,
            'ip'        => $a['ip'],
            'creadoEn'  => $a['creado_en'],
        ], $pagina, $porPagina));
    }
}
