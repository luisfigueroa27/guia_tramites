<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Controllers\Controller;
use App\Controllers\PerfilController;
use App\Core\Auth;
use App\Core\HttpException;
use App\Core\Request;
use App\Models\Sesion;
use App\Models\Usuario;
use App\Views\PaginaView;
use App\Views\UsuarioView;

/** Gestión de cuentas: el administrador crea estudiantes y administradores (Historia 5: RF-25, RF-26). */
final class UsuarioController extends Controller
{
    /** GET /admin/usuarios */
    public function index(Request $req, array $p): void
    {
        [$pagina, $porPagina] = $this->paginacion($req);
        $f = ['q' => $req->query('q', ''), 'rol' => $req->query('rol', ''), 'activo' => $req->query('activo', '')];
        $this->ok(PaginaView::de(Usuario::listar($f, $pagina, $porPagina), [UsuarioView::class, 'item'], $pagina, $porPagina));
    }

    /** GET /admin/usuarios/{id} */
    public function ver(Request $req, array $p): void
    {
        $this->ok(UsuarioView::item($this->obtener($p)));
    }

    /** POST /admin/usuarios */
    public function crear(Request $req, array $p): void
    {
        $d = $this->solo($req->json(), ['dni', 'nombres', 'apellidos', 'rol', 'password', ...array_keys(Usuario::CAMPOS_PERFIL)]);
        PerfilController::validarCamposPerfil($d)
            ->requerido('dni', 'Escribe el DNI.')->regex('dni', '/^\d{8}$/', 'El DNI debe tener 8 dígitos.')
            ->requerido('nombres', 'Escribe los nombres.')->texto('nombres', 2, 100)
            ->requerido('apellidos', 'Escribe los apellidos.')->texto('apellidos', 2, 100)
            ->requerido('rol', 'Elige el rol.')->enLista('rol', Usuario::ROLES, 'El rol debe ser estudiante o administrador.')
            ->requerido('password', 'Escribe una contraseña temporal.')->password('password')
            ->validar();
        $id = Usuario::crear($d, Auth::id($req));
        $this->auditar($req, 'crear', 'usuario', $id, ['dni' => $d['dni'], 'rol' => $d['rol']]);
        $this->ok(UsuarioView::item(Usuario::buscar($id)), 201);
    }

    /** PUT /admin/usuarios/{id} */
    public function actualizar(Request $req, array $p): void
    {
        $antes = $this->obtener($p);
        $d = $this->solo($req->json(), ['nombres', 'apellidos', 'rol', 'activo', ...array_keys(Usuario::CAMPOS_PERFIL)]);
        PerfilController::validarCamposPerfil($d)
            ->texto('nombres', 2, 100)->texto('apellidos', 2, 100)
            ->enLista('rol', Usuario::ROLES, 'El rol debe ser estudiante o administrador.')
            ->booleano('activo')
            ->validar();
        Usuario::actualizarAdmin((int) $antes['id'], $d, Auth::id($req));
        $despues = Usuario::buscar((int) $antes['id']);
        $this->auditar($req, 'editar', 'usuario', (int) $antes['id'], [
            'dni' => $antes['dni'],
            'cambios' => array_filter([
                'rol'    => $antes['rol'] !== $despues['rol'] ? [$antes['rol'], $despues['rol']] : null,
                'activo' => $antes['activo'] !== $despues['activo'] ? [(bool) $antes['activo'], (bool) $despues['activo']] : null,
            ]),
        ]);
        $this->ok(UsuarioView::item($despues));
    }

    /** POST /admin/usuarios/{id}/restablecer-password */
    public function restablecerPassword(Request $req, array $p): void
    {
        $u = $this->obtener($p);
        $d = $req->json();
        (new \App\Core\Validator($d))->requerido('password', 'Escribe la contraseña temporal.')->password('password')->validar();
        Usuario::cambiarPassword((int) $u['id'], $d['password'], true);
        Sesion::revocarDeUsuario((int) $u['id']);
        $this->auditar($req, 'restablecer_password', 'usuario', (int) $u['id'], ['dni' => $u['dni']]);
        $this->ok(UsuarioView::item(Usuario::buscar((int) $u['id'])));
    }

    private function obtener(array $p): array
    {
        $id = filter_var($p['id'] ?? null, FILTER_VALIDATE_INT);
        return ($id ? Usuario::buscar($id) : null) ?? throw HttpException::noEncontrado('Usuario no encontrado.');
    }
}
