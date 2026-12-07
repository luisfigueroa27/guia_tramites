<?php
/**
 * Configuración de la API. Copia este archivo como config.php y completa los datos de cPanel.
 * config.php NO se sube al repositorio (está en .gitignore) y el .htaccess impide abrirlo desde el navegador.
 */
return [
    // Base de datos creada en cPanel → "Manage My Databases"
    'db' => [
        'host'     => 'localhost',
        'puerto'   => 3306,
        'nombre'   => 'tecnol10_guia',      // nombre completo, con el prefijo de la cuenta
        'usuario'  => 'tecnol10_guiaapp',
        'clave'    => 'CAMBIAR',
    ],

    // Clave secreta para firmar los JWT: al menos 32 caracteres aleatorios.
    // Generar con:  php -r "echo bin2hex(random_bytes(32));"
    'jwt_secreto' => 'CAMBIAR_POR_UNA_CLAVE_LARGA_Y_ALEATORIA',

    // Duración de la sesión en horas
    'sesion_horas' => 8,

    // true en producción (HTTPS). Solo poner false si se prueba sin HTTPS en una IP que no sea localhost.
    'cookie_segura' => true,

    // Nombre de la cookie de sesión
    'cookie_nombre' => 'guia_token',

    // Muestra el detalle de los errores en la respuesta. Siempre false en producción.
    'depurar' => false,

    // Zona horaria del instituto
    'zona_horaria' => 'America/Lima',
];
