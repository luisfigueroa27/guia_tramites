<?php
declare(strict_types=1);

namespace App\Views;

/**
 * Datos completos de la guía pública en una sola respuesta.
 * Reproduce la forma de los JSON de la versión 1 para que el frontend porte la lógica sin cambios.
 */
final class GuiaView
{
    public static function armar(array $config, array $categorias, array $tramites, array $procesos): array
    {
        $cats = [];
        foreach ($categorias as $c) {
            $cats[$c['id']] = ['nombre' => $c['nombre'], 'perfiles' => json_decode((string) $c['perfiles'], true) ?: []];
        }
        $mpa = $config['mpa'] ?? [];
        return [
            'uit'        => $config['uit'] ?? 0,
            'fuente'     => $config['fuente'] ?? '',
            'categorias' => $cats,
            'perfiles'   => $config['perfiles'] ?? [],
            'programas'  => $config['programas'] ?? [],
            'semestres'  => $config['semestres'] ?? [],
            'tramites'   => array_map([TramiteView::class, 'publico'], $tramites),
            'mpa'        => [
                'fuente'        => $mpa['fuente'] ?? '',
                'nota'          => $mpa['nota'] ?? null,
                'modalidadPago' => $mpa['modalidadPago'] ?? null,
                'procesos'      => array_map(static fn ($p) => [
                    'id'          => $p['id'],
                    'nombre'      => $p['nombre'],
                    'pagina'      => $p['pagina'] === null ? null : (int) $p['pagina'],
                    'tupa'        => $p['tramites'],
                    'descripcion' => $p['descripcion'],
                    'requisitos'  => json_decode((string) $p['requisitos'], true) ?: [],
                    'costo'       => $p['costo'] === null ? $p['costo_texto'] : TramiteView::costo($p),
                    'plazoDias'   => $p['plazo_dias'] === null ? null : (int) $p['plazo_dias'],
                    'pasos'       => json_decode((string) $p['pasos'], true) ?: [],
                    'nota'        => $p['nota'],
                ], $procesos),
            ],
            'rutas'      => $config['rutas'] ?? [],
            'glosario'   => $config['glosario'] ?? [],
            'buscador'   => $config['buscador'] ?? ['palabrasIgnoradas' => [], 'sinonimos' => new \stdClass(), 'intenciones' => []],
        ];
    }
}
