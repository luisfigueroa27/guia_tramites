<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Database;
use App\Core\Request;
use App\Models\Categoria;
use App\Models\Configuracion;
use App\Models\MpaProceso;
use App\Models\Tramite;
use App\Views\GuiaView;

/** Guía pública: todos los datos que la página necesita en una sola petición (RF-01, RF-02). */
final class GuiaController extends Controller
{
    public function index(Request $req, array $p): void
    {
        header('Cache-Control: no-cache');
        $this->ok(GuiaView::armar(
            Configuracion::todas(),
            Categoria::todas(),
            Tramite::activos(),
            MpaProceso::todosConTramites()
        ));
    }

    public function salud(Request $req, array $p): void
    {
        $db = false;
        try {
            $db = (bool) Database::pdo()->query('SELECT 1')->fetchColumn();
        } catch (\Throwable) {
        }
        $this->ok(['ok' => $db, 'db' => $db, 'hora' => date('c')], $db ? 200 : 503);
    }
}
