<?php
declare(strict_types=1);

namespace App\Models;

final class Categoria extends Model
{
    public static function todas(): array
    {
        return self::todos('SELECT id, nombre, perfiles FROM categorias ORDER BY orden, nombre');
    }

    public static function existe(string $id): bool
    {
        return (bool) self::valor('SELECT 1 FROM categorias WHERE id = ?', [$id]);
    }
}
