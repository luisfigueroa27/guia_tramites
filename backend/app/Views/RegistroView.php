<?php
declare(strict_types=1);

namespace App\Views;

use App\Models\Registro;

/** Vista JSON de un registro de "Mis trámites". */
final class RegistroView
{
    public static function item(array $r, ?array $historial = null, bool $conUsuario = false): array
    {
        $fechaEstimada = $r['fecha_presentacion']
            ? Registro::sumarDiasHabiles($r['fecha_presentacion'], (int) $r['t_plazo_dias'])
            : null;
        $res = [
            'id'                 => (int) $r['id'],
            'estado'             => $r['estado'],
            'requisitosMarcados' => json_decode((string) $r['requisitos_marcados'], true) ?: [],
            'nroRecibo'          => $r['nro_recibo'],
            'nroExpediente'      => $r['nro_expediente'],
            'fechaPresentacion'  => $r['fecha_presentacion'],
            'fechaEstimada'      => $fechaEstimada,
            'notas'              => $r['notas'],
            'observacion'        => $r['observacion'],
            'creadoEn'           => $r['creado_en'],
            'actualizadoEn'      => $r['actualizado_en'],
            'tramite'            => [
                'id'        => (int) $r['tramite_id'],
                'codigo'    => $r['t_codigo'],
                'nombre'    => $r['t_nombre'],
                'costo'     => TramiteView::costo($r, 't_'),
                'plazoDias' => (int) $r['t_plazo_dias'],
                'inicio'    => $r['t_inicio'],
                'resuelve'  => $r['t_resuelve'],
                'activo'    => (bool) $r['t_activo'],
            ],
        ];
        if ($conUsuario) {
            $res['usuario'] = ['id' => (int) $r['usuario_id'], 'dni' => $r['u_dni'], 'nombres' => $r['u_nombres'], 'apellidos' => $r['u_apellidos']];
        }
        if ($historial !== null) {
            $res['historial'] = array_map(static fn ($h) => [
                'estadoAnterior' => $h['estado_anterior'],
                'estadoNuevo'    => $h['estado_nuevo'],
                'comentario'     => $h['comentario'],
                'autor'          => $h['autor'],
                'autorRol'       => $h['autor_rol'],
                'creadoEn'       => $h['creado_en'],
            ], $historial);
        }
        return $res;
    }
}
