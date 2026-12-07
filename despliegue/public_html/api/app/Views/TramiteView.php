<?php
declare(strict_types=1);

namespace App\Views;

/** Vista JSON de un trámite. Misma forma que tramites.json de la versión 1 (más id y soloMpa). */
final class TramiteView
{
    public static function costo(array $f, string $prefijo = ''): float|int|string
    {
        $c = $f[$prefijo . 'costo'];
        if ($c === null) {
            return (string) $f[$prefijo . 'costo_texto'];
        }
        $n = (float) $c;
        return floor($n) == $n ? (int) $n : $n;
    }

    private static function numero(mixed $v): float|int
    {
        $n = (float) $v;
        return floor($n) == $n ? (int) $n : $n;
    }

    public static function publico(array $f): array
    {
        return [
            'id'            => (int) $f['id'],
            'codigo'        => $f['codigo'],
            'nombre'        => $f['nombre'],
            'requisitos'    => $f['requisitos'] ?? [],
            'porcentajeUIT' => self::numero($f['porcentaje_uit']),
            'costo'         => self::costo($f),
            'plazoDias'     => (int) $f['plazo_dias'],
            'inicio'        => $f['inicio'],
            'resuelve'      => $f['resuelve'],
            'categoria'     => $f['categoria_id'],
            'soloMpa'       => (bool) $f['solo_mpa'],
        ];
    }

    public static function admin(array $f): array
    {
        return self::publico($f) + [
            'activo'          => (bool) $f['activo'],
            'categoriaNombre' => $f['categoria_nombre'] ?? null,
            'registros'       => (int) ($f['total_registros'] ?? 0),
            'actualizadoEn'   => $f['actualizado_en'] ?? null,
        ];
    }
}
