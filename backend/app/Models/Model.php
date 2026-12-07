<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database;
use PDO;

/** Utilidades comunes de los modelos. Todo el SQL de la aplicación vive en esta carpeta. */
abstract class Model
{
    protected static function db(): PDO
    {
        return Database::pdo();
    }

    protected static function uno(string $sql, array $params = []): ?array
    {
        $st = self::db()->prepare($sql);
        $st->execute($params);
        $fila = $st->fetch();
        return $fila === false ? null : $fila;
    }

    protected static function todos(string $sql, array $params = []): array
    {
        $st = self::db()->prepare($sql);
        $st->execute($params);
        return $st->fetchAll();
    }

    protected static function valor(string $sql, array $params = []): mixed
    {
        $st = self::db()->prepare($sql);
        $st->execute($params);
        return $st->fetchColumn();
    }

    protected static function ejecutar(string $sql, array $params = []): int
    {
        $st = self::db()->prepare($sql);
        $st->execute($params);
        return $st->rowCount();
    }

    protected static function ultimoId(): int
    {
        return (int) self::db()->lastInsertId();
    }

    /** Escapa % y _ para usar un texto del usuario dentro de LIKE. */
    protected static function like(string $texto): string
    {
        return '%' . addcslashes($texto, '%_\\') . '%';
    }

    /** Paginación estándar: devuelve [limit, offset]. */
    protected static function limites(int $pagina, int $porPagina): array
    {
        return [$porPagina, ($pagina - 1) * $porPagina];
    }
}
