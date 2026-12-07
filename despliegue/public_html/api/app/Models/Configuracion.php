<?php
declare(strict_types=1);

namespace App\Models;

/** Datos de la guía guardados como JSON: uit, perfiles, programas, semestres, rutas, glosario, buscador, mpa. */
final class Configuracion extends Model
{
    public static function todas(): array
    {
        $res = [];
        foreach (self::todos('SELECT clave, valor FROM configuracion') as $f) {
            $res[$f['clave']] = json_decode((string) $f['valor'], true);
        }
        return $res;
    }

    public static function obtener(string $clave, mixed $porDefecto = null): mixed
    {
        $v = self::valor('SELECT valor FROM configuracion WHERE clave = ?', [$clave]);
        return $v === false ? $porDefecto : json_decode((string) $v, true);
    }

    public static function guardar(string $clave, mixed $valor, ?int $usuarioId): void
    {
        self::ejecutar(
            'INSERT INTO configuracion (clave, valor, actualizado_por) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE valor = VALUES(valor), actualizado_por = VALUES(actualizado_por)',
            [$clave, json_encode($valor, JSON_UNESCAPED_UNICODE), $usuarioId]
        );
    }
}
