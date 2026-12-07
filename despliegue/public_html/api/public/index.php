<?php
/**
 * Front controller: toda petición a /api/* llega aquí (ver .htaccess).
 * Flujo MVC: Router → middleware (sesión, rol, CSRF) → Controlador → Modelo → Vista (JSON).
 */
declare(strict_types=1);

require dirname(__DIR__) . '/app/bootstrap.php';

use App\Core\Request;

/** @var App\Core\Router $router */
$router = require APP_ROOT . '/routes.php';
$router->despachar(new Request());
