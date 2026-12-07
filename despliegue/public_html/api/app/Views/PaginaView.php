<?php
declare(strict_types=1);

namespace App\Views;

/** Envoltorio estándar de listados paginados. */
final class PaginaView
{
    public static function de(array $resultado, callable $item, int $pagina, int $porPagina): array
    {
        return [
            'datos'     => array_map($item, $resultado['filas']),
            'total'     => $resultado['total'],
            'pagina'    => $pagina,
            'porPagina' => $porPagina,
            'paginas'   => max(1, (int) ceil($resultado['total'] / $porPagina)),
        ];
    }
}
