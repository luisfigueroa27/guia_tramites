<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Controllers\Controller;
use App\Core\Auth;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Validator;
use App\Models\Registro;
use App\Views\PaginaView;
use App\Views\RegistroView;

/** Seguimiento de los trámites de todos los estudiantes (RF-27). */
final class RegistroController extends Controller
{
    /** GET /admin/registros */
    public function index(Request $req, array $p): void
    {
        [$pagina, $porPagina] = $this->paginacion($req);
        $f = ['q' => $req->query('q', ''), 'estado' => $req->query('estado', ''), 'tramite' => $req->query('tramite', '')];
        $this->ok(PaginaView::de(Registro::listarAdmin($f, $pagina, $porPagina), static fn ($r) => RegistroView::item($r, null, true), $pagina, $porPagina));
    }

    /** GET /admin/registros/{id} */
    public function ver(Request $req, array $p): void
    {
        $r = $this->obtener($p);
        $this->ok(RegistroView::item($r, Registro::historial((int) $r['id']), true));
    }

    /** PATCH /admin/registros/{id}  { estado, observacion } */
    public function actualizar(Request $req, array $p): void
    {
        $r = $this->obtener($p);
        $d = $this->solo($req->json(), ['estado', 'observacion']);
        $v = (new Validator($d))->requerido('estado', 'Elige el estado.')->enLista('estado', Registro::ESTADOS, 'Estado no válido.')->texto('observacion', 0, 2000);
        if (in_array($d['estado'] ?? '', ['observado', 'cancelado'], true) && trim((string) ($d['observacion'] ?? '')) === '') {
            $v->agregarError('observacion', 'Explica al estudiante qué debe corregir o por qué se cancela.');
        }
        $v->validar();
        $comentario = trim((string) ($d['observacion'] ?? '')) ?: null;
        Registro::actualizar((int) $r['id'], $d, Auth::id($req), $comentario);
        $this->auditar($req, 'editar', 'registro', (int) $r['id'], ['dni' => $r['u_dni'], 'tramite' => $r['t_codigo'], 'estado' => [$r['estado'], $d['estado']]]);
        $r = Registro::buscar((int) $r['id']);
        $this->ok(RegistroView::item($r, Registro::historial((int) $r['id']), true));
    }

    private function obtener(array $p): array
    {
        $id = filter_var($p['id'] ?? null, FILTER_VALIDATE_INT);
        return ($id ? Registro::buscar($id) : null) ?? throw HttpException::noEncontrado('Registro no encontrado.');
    }
}
