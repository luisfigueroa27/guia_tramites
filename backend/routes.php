<?php
/**
 * Rutas de la API (ver specs/001-guia-tramites-v2/contracts/api.md).
 * Opciones: 'auth' => sesión obligatoria · 'rol' => 'administrador' · 'permiteCambioPendiente' => accesible con contraseña temporal.
 */
declare(strict_types=1);

use App\Controllers\Admin\PanelController;
use App\Controllers\Admin\RegistroController as AdminRegistroController;
use App\Controllers\Admin\TramiteController;
use App\Controllers\Admin\UsuarioController;
use App\Controllers\AuthController;
use App\Controllers\GuiaController;
use App\Controllers\PerfilController;
use App\Controllers\RegistroController;
use App\Core\Router;

$r = new Router();
$sesion = ['auth' => true];
$admin = ['rol' => 'administrador'];

// Públicas
$r->get('/salud', [GuiaController::class, 'salud']);
$r->get('/guia', [GuiaController::class, 'index']);

// Autenticación
$r->post('/auth/login', [AuthController::class, 'login']);
$r->post('/auth/logout', [AuthController::class, 'logout']);
$r->get('/auth/yo', [AuthController::class, 'yo'], ['auth' => true, 'permiteCambioPendiente' => true]);
$r->post('/auth/cambiar-password', [AuthController::class, 'cambiarPassword'], ['auth' => true, 'permiteCambioPendiente' => true]);

// Perfil y Mis trámites
$r->put('/perfil', [PerfilController::class, 'actualizar'], $sesion);
$r->get('/registros', [RegistroController::class, 'index'], $sesion);
$r->post('/registros', [RegistroController::class, 'crear'], $sesion);
$r->post('/registros/importar', [RegistroController::class, 'importar'], $sesion);
$r->get('/registros/{id}', [RegistroController::class, 'ver'], $sesion);
$r->patch('/registros/{id}', [RegistroController::class, 'actualizar'], $sesion);
$r->delete('/registros/{id}', [RegistroController::class, 'eliminar'], $sesion);

// Administración
$r->get('/admin/resumen', [PanelController::class, 'resumen'], $admin);
$r->get('/admin/auditoria', [PanelController::class, 'auditoria'], $admin);

$r->get('/admin/tramites', [TramiteController::class, 'index'], $admin);
$r->post('/admin/tramites', [TramiteController::class, 'crear'], $admin);
$r->get('/admin/tramites/{id}', [TramiteController::class, 'ver'], $admin);
$r->put('/admin/tramites/{id}', [TramiteController::class, 'actualizar'], $admin);
$r->delete('/admin/tramites/{id}', [TramiteController::class, 'eliminar'], $admin);
$r->put('/admin/configuracion/uit', [TramiteController::class, 'actualizarUit'], $admin);

$r->get('/admin/usuarios', [UsuarioController::class, 'index'], $admin);
$r->post('/admin/usuarios', [UsuarioController::class, 'crear'], $admin);
$r->get('/admin/usuarios/{id}', [UsuarioController::class, 'ver'], $admin);
$r->put('/admin/usuarios/{id}', [UsuarioController::class, 'actualizar'], $admin);
$r->post('/admin/usuarios/{id}/restablecer-password', [UsuarioController::class, 'restablecerPassword'], $admin);

$r->get('/admin/registros', [AdminRegistroController::class, 'index'], $admin);
$r->get('/admin/registros/{id}', [AdminRegistroController::class, 'ver'], $admin);
$r->patch('/admin/registros/{id}', [AdminRegistroController::class, 'actualizar'], $admin);

return $r;
