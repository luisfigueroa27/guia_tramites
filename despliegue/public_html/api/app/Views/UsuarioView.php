<?php
declare(strict_types=1);

namespace App\Views;

/** Vista JSON de un usuario. Nunca expone password_hash. */
final class UsuarioView
{
    public static function item(array $u): array
    {
        return [
            'id'                  => (int) $u['id'],
            'dni'                 => $u['dni'],
            'nombres'             => $u['nombres'],
            'apellidos'           => $u['apellidos'],
            'rol'                 => $u['rol'],
            'email'               => $u['email'],
            'celular'             => $u['celular'],
            'condicion'           => $u['condicion'],
            'programa'            => $u['programa'],
            'semestre'            => $u['semestre'],
            'codigoEstudiante'    => $u['codigo_estudiante'],
            'domicilio'           => $u['domicilio'],
            'distrito'            => $u['distrito'],
            'debeCambiarPassword' => (bool) $u['debe_cambiar_password'],
            'activo'              => (bool) $u['activo'],
            'ultimoAcceso'        => $u['ultimo_acceso'],
            'creadoEn'            => $u['creado_en'],
        ];
    }
}
