<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Validator;
use App\Models\IntentoLogin;
use App\Models\Sesion;
use App\Models\Usuario;
use App\Views\UsuarioView;

/** Inicio y cierre de sesión con DNI y contraseña (Historia 2). */
final class AuthController extends Controller
{
    /** POST /auth/login — RF-07, RF-10 */
    public function login(Request $req, array $p): void
    {
        $d = $req->json();
        (new Validator($d))
            ->requerido('dni', 'Escribe tu DNI.')
            ->regex('dni', '/^\d{8}$/', 'El DNI debe tener 8 dígitos.')
            ->requerido('password', 'Escribe tu contraseña.')
            ->validar();

        $dni = $d['dni'];
        $ip = $req->ip();
        if (IntentoLogin::bloqueado($dni, $ip)) {
            throw new HttpException(429, 'Demasiados intentos fallidos. Espera ' . IntentoLogin::VENTANA_MIN . ' minutos o pide a la oficina que restablezca tu contraseña.');
        }

        $u = Usuario::porDni($dni);
        // Se verifica la contraseña incluso si el DNI no existe, para no revelar qué DNI están registrados por el tiempo de respuesta
        $hash = $u['password_hash'] ?? '$2y$12$SJiotqnGcRSnNvN7TVUdV.lWtUskVyD5vsCaGu/vKv/JMb3txR/fm';
        $valida = password_verify((string) $d['password'], $hash);

        if (!$u || !$valida) {
            IntentoLogin::registrar($dni, $ip, false);
            $this->auditar($req, 'login_fallido', 'usuario', $u['id'] ?? null, ['dni' => $dni]);
            throw HttpException::noAutenticado('DNI o contraseña incorrectos.');
        }
        if (!(int) $u['activo']) {
            IntentoLogin::registrar($dni, $ip, false);
            throw HttpException::noAutenticado('Tu cuenta está desactivada. Comunícate con la oficina.');
        }

        IntentoLogin::registrar($dni, $ip, true);
        if (password_needs_rehash($u['password_hash'], PASSWORD_BCRYPT, ['cost' => 12])) {
            Usuario::cambiarPassword((int) $u['id'], (string) $d['password'], (bool) $u['debe_cambiar_password']);
        }
        Usuario::registrarAcceso((int) $u['id']);
        Auth::iniciarSesion($u, $req);
        $this->auditar($req, 'login', 'usuario', (int) $u['id']);
        $this->ok(['usuario' => UsuarioView::item(Usuario::buscar((int) $u['id']))]);
    }

    /** POST /auth/logout — RF-11 */
    public function logout(Request $req, array $p): void
    {
        Auth::cerrarSesion($req);
        $this->sinContenido();
    }

    /** GET /auth/yo */
    public function yo(Request $req, array $p): void
    {
        $this->ok(['usuario' => UsuarioView::item($this->usuarioActual($req))]);
    }

    /** POST /auth/cambiar-password — RF-08, RF-09 */
    public function cambiarPassword(Request $req, array $p): void
    {
        $u = $this->usuarioActual($req);
        $d = $req->json();
        $v = (new Validator($d))
            ->requerido('actual', 'Escribe tu contraseña actual.')
            ->requerido('nueva', 'Escribe la nueva contraseña.')
            ->password('nueva');
        if (isset($d['actual'], $d['nueva']) && $d['actual'] === $d['nueva']) {
            $v->agregarError('nueva', 'La nueva contraseña debe ser distinta de la actual.');
        }
        if (isset($d['nueva']) && is_string($d['nueva']) && $d['nueva'] === $u['dni']) {
            $v->agregarError('nueva', 'No uses tu DNI como contraseña.');
        }
        $v->validar();
        if (!password_verify((string) $d['actual'], $u['password_hash'])) {
            throw HttpException::invalido(['actual' => 'La contraseña actual no es correcta.']);
        }
        Usuario::cambiarPassword((int) $u['id'], $d['nueva'], false);
        // Cierra las otras sesiones abiertas del usuario
        Sesion::revocarDeUsuario((int) $u['id'], Auth::jti($req));
        $this->auditar($req, 'cambiar_password', 'usuario', (int) $u['id']);
        $this->ok(['usuario' => UsuarioView::item(Usuario::buscar((int) $u['id']))]);
    }
}
