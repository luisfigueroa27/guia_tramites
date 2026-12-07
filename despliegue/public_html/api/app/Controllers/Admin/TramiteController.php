<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Controllers\Controller;
use App\Core\Auth;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Validator;
use App\Models\Categoria;
use App\Models\Configuracion;
use App\Models\MpaProceso;
use App\Models\Tramite;
use App\Views\PaginaView;
use App\Views\TramiteView;

/** CRUD de trámites del panel de administración (Historia 4: RF-21 a RF-24). */
final class TramiteController extends Controller
{
    /** GET /admin/tramites */
    public function index(Request $req, array $p): void
    {
        [$pagina, $porPagina] = $this->paginacion($req);
        $filtros = ['q' => $req->query('q', ''), 'categoria' => $req->query('categoria', ''), 'activo' => $req->query('activo', '')];
        $this->ok(PaginaView::de(Tramite::listar($filtros, $pagina, $porPagina), [TramiteView::class, 'admin'], $pagina, $porPagina));
    }

    /** GET /admin/tramites/{id} */
    public function ver(Request $req, array $p): void
    {
        $t = $this->obtener($p);
        $this->ok(TramiteView::admin($t) + ['mpa' => MpaProceso::deTramite($t['codigo'])]);
    }

    /** Valida los datos del formulario. En la edición el código no se envía (es inmutable). */
    private function validar(array $d, bool $creando): void
    {
        $v = new Validator($d);
        if ($creando) {
            $v->requerido('codigo', 'Escribe el código del TUPA.')
              ->regex('codigo', '/^[A-Za-z0-9.\-]{1,20}$/', 'Usa solo letras, números, puntos o guiones (máx. 20).');
        }
        $v->requerido('nombre', 'Escribe el nombre del trámite.')->texto('nombre', 3, 255)
          ->requerido('categoria', 'Elige una categoría.')
          ->requerido('costo', 'Escribe el costo (0 si es gratuito) o un texto como "Según MINEDU".')
          ->numero('porcentajeUIT', 0, 1000, 'El % de UIT debe estar entre 0 y 1000.')
          ->requerido('plazoDias', 'Escribe el plazo en días hábiles.')->entero('plazoDias', 1, 365, 'El plazo debe estar entre 1 y 365 días hábiles.')
          ->requerido('inicio', 'Indica dónde empieza el trámite.')->texto('inicio', 2, 80)
          ->requerido('resuelve', 'Indica quién lo resuelve.')->texto('resuelve', 2, 160)
          ->listaTextos('requisitos', 40, 500)
          ->booleano('activo')->booleano('soloMpa');
        if (isset($d['categoria']) && is_string($d['categoria']) && !Categoria::existe($d['categoria'])) {
            $v->agregarError('categoria', 'La categoría no existe.');
        }
        if (array_key_exists('costo', $d) && $d['costo'] !== null && $d['costo'] !== '') {
            $c = $d['costo'];
            if (is_numeric($c)) {
                if ((float) $c < 0 || (float) $c > 1000000) {
                    $v->agregarError('costo', 'El costo debe estar entre 0 y 1 000 000.');
                }
            } elseif (!is_string($c) || mb_strlen(trim($c)) < 2 || mb_strlen($c) > 120) {
                $v->agregarError('costo', 'Escribe un monto o un texto de 2 a 120 caracteres.');
            }
        }
        $v->validar();
    }

    /** POST /admin/tramites */
    public function crear(Request $req, array $p): void
    {
        $d = $req->json();
        $this->validar($d, true);
        $d['codigo'] = trim($d['codigo']);
        if (Tramite::existeCodigo($d['codigo'])) {
            throw HttpException::conflicto('Ya existe un trámite con ese código.', ['campos' => ['codigo' => 'Ya existe un trámite con ese código.']]);
        }
        $id = Tramite::crear($d, Auth::id($req));
        $t = Tramite::buscar($id);
        $this->auditar($req, 'crear', 'tramite', $id, ['codigo' => $t['codigo'], 'nombre' => $t['nombre']]);
        $this->ok(TramiteView::admin($t), 201);
    }

    /** PUT /admin/tramites/{id} */
    public function actualizar(Request $req, array $p): void
    {
        $antes = $this->obtener($p);
        $d = $req->json();
        unset($d['codigo']); // el código no se cambia
        $this->validar($d, false);
        Tramite::actualizar((int) $antes['id'], $d, Auth::id($req));
        $despues = Tramite::buscar((int) $antes['id']);
        $this->auditar($req, 'editar', 'tramite', (int) $antes['id'], [
            'codigo' => $antes['codigo'],
            'antes'  => TramiteView::publico($antes) + ['activo' => (bool) $antes['activo']],
            'despues'=> TramiteView::publico($despues) + ['activo' => (bool) $despues['activo']],
        ]);
        $this->ok(TramiteView::admin($despues));
    }

    /** DELETE /admin/tramites/{id} */
    public function eliminar(Request $req, array $p): void
    {
        $t = $this->obtener($p);
        Tramite::eliminar((int) $t['id']);
        $this->auditar($req, 'eliminar', 'tramite', (int) $t['id'], TramiteView::publico($t));
        $this->sinContenido();
    }

    /** PUT /admin/configuracion/uit — RF-24 */
    public function actualizarUit(Request $req, array $p): void
    {
        $d = $req->json();
        (new Validator($d))->requerido('uit', 'Escribe el valor de la UIT.')->numero('uit', 1000, 100000, 'La UIT debe estar entre S/ 1,000 y S/ 100,000.')->validar();
        $antes = Configuracion::obtener('uit');
        $uit = round((float) $d['uit'], 2);
        $uit = floor($uit) == $uit ? (int) $uit : $uit;
        Configuracion::guardar('uit', $uit, Auth::id($req));
        $this->auditar($req, 'editar', 'configuracion', 'uit', ['antes' => $antes, 'despues' => $uit]);
        $this->ok(['uit' => $uit]);
    }

    private function obtener(array $p): array
    {
        $id = filter_var($p['id'] ?? null, FILTER_VALIDATE_INT);
        return ($id ? Tramite::buscar($id) : null) ?? throw HttpException::noEncontrado('Trámite no encontrado.');
    }
}
