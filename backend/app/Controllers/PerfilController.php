<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Validator;
use App\Models\Usuario;
use App\Views\UsuarioView;

/** Datos personales del usuario para precargar el FUT (RF-19). */
final class PerfilController extends Controller
{
    public static function validarCamposPerfil(array $d): Validator
    {
        return (new Validator($d))
            ->email('email')
            ->regex('celular', '/^9\d{8}$/', 'El celular debe tener 9 dígitos y empezar con 9.')
            ->enLista('condicion', Usuario::CONDICIONES)
            ->texto('programa', 0, 120)
            ->texto('semestre', 0, 4)
            ->texto('codigoEstudiante', 0, 30)
            ->texto('domicilio', 0, 200)
            ->texto('distrito', 0, 120);
    }

    /** PUT /perfil */
    public function actualizar(Request $req, array $p): void
    {
        $u = $this->usuarioActual($req);
        $d = $this->solo($req->json(), array_keys(Usuario::CAMPOS_PERFIL));
        self::validarCamposPerfil($d)->validar();
        Usuario::actualizarPerfil((int) $u['id'], $d);
        $this->ok(['usuario' => UsuarioView::item(Usuario::buscar((int) $u['id']))]);
    }
}
