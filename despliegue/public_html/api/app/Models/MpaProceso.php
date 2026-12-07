<?php
declare(strict_types=1);

namespace App\Models;

/** Procesos del Manual de Procesos Académicos (solo lectura). */
final class MpaProceso extends Model
{
    /** Todos los procesos con la lista de códigos de trámite que cubren. */
    public static function todosConTramites(): array
    {
        $vinculos = [];
        foreach (self::todos('SELECT proceso_id, tramite_codigo FROM mpa_proceso_tramite') as $v) {
            $vinculos[$v['proceso_id']][] = $v['tramite_codigo'];
        }
        $procesos = self::todos('SELECT * FROM mpa_procesos ORDER BY orden, id');
        foreach ($procesos as &$p) {
            $p['tramites'] = $vinculos[$p['id']] ?? [];
        }
        return $procesos;
    }

    /** Procesos vinculados a un código de trámite (para la ficha del panel). */
    public static function deTramite(string $codigo): array
    {
        return self::todos(
            'SELECT p.id, p.nombre, p.pagina FROM mpa_procesos p
             JOIN mpa_proceso_tramite v ON v.proceso_id = p.id WHERE v.tramite_codigo = ? ORDER BY p.orden',
            [$codigo]
        );
    }
}
