<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Validator;
use App\Models\Registro;
use App\Models\Tramite;
use App\Views\RegistroView;

/** "Mis trámites" del usuario con sesión. Cada consulta filtra por el dueño (RF-13 a RF-18). */
final class RegistroController extends Controller
{
    private function lista(int $usuarioId): array
    {
        return array_map(static fn ($r) => RegistroView::item($r), Registro::deUsuario($usuarioId));
    }

    /** GET /registros */
    public function index(Request $req, array $p): void
    {
        $this->ok($this->lista((int) $this->usuarioActual($req)['id']));
    }

    /** POST /registros  { tramite: "5.4" } */
    public function crear(Request $req, array $p): void
    {
        $uid = (int) $this->usuarioActual($req)['id'];
        $d = $req->json();
        (new Validator($d))->requerido('tramite', 'Indica el código del trámite.')->texto('tramite', 1, 20)->validar();
        $ids = Tramite::idsActivosPorCodigo([$d['tramite']]);
        if (!$ids) {
            throw HttpException::noEncontrado('Ese trámite no existe o ya no está disponible.');
        }
        [$id, $creado] = Registro::agregar($uid, $ids[$d['tramite']]);
        $this->ok(RegistroView::item(Registro::delUsuario($id, $uid)), $creado ? 201 : 200);
    }

    /** POST /registros/importar  { tramites: ["5.4", "2.7"] } — trae la lista guardada en el navegador (RF-18). */
    public function importar(Request $req, array $p): void
    {
        $uid = (int) $this->usuarioActual($req)['id'];
        $d = $req->json();
        (new Validator($d))->requerido('tramites')->listaTextos('tramites', 100, 20)->validar();
        foreach (Tramite::idsActivosPorCodigo(array_values(array_unique($d['tramites']))) as $tramiteId) {
            Registro::agregar($uid, $tramiteId);
        }
        $this->ok($this->lista($uid));
    }

    /** GET /registros/{id} */
    public function ver(Request $req, array $p): void
    {
        $uid = (int) $this->usuarioActual($req)['id'];
        $r = Registro::delUsuario((int) $p['id'], $uid);
        $this->ok(RegistroView::item($r, Registro::historial((int) $r['id'])));
    }

    public static function validarCambios(array $d): void
    {
        (new Validator($d))
            ->enLista('estado', Registro::ESTADOS, 'Estado no válido.')
            ->listaTextos('requisitosMarcados', 80, 500)
            ->texto('nroRecibo', 0, 40)
            ->texto('nroExpediente', 0, 40)
            ->fecha('fechaPresentacion', true)
            ->texto('notas', 0, 2000)
            ->validar();
    }

    /** PATCH /registros/{id} */
    public function actualizar(Request $req, array $p): void
    {
        $uid = (int) $this->usuarioActual($req)['id'];
        $r = Registro::delUsuario((int) $p['id'], $uid);
        $d = $this->solo($req->json(), ['estado', 'requisitosMarcados', 'nroRecibo', 'nroExpediente', 'fechaPresentacion', 'notas']);
        self::validarCambios($d);
        Registro::actualizar((int) $r['id'], $d, $uid);
        $this->ok(RegistroView::item(Registro::delUsuario((int) $r['id'], $uid), Registro::historial((int) $r['id'])));
    }

    /** DELETE /registros/{id} */
    public function eliminar(Request $req, array $p): void
    {
        $uid = (int) $this->usuarioActual($req)['id'];
        $r = Registro::delUsuario((int) $p['id'], $uid);
        Registro::eliminar((int) $r['id']);
        $this->sinContenido();
    }
}
