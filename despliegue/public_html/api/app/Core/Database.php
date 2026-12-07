<?php
declare(strict_types=1);

namespace App\Core;

use PDO;

/** Conexión PDO única a MySQL/MariaDB. Solo los modelos la usan. */
final class Database
{
    private static ?PDO $pdo = null;

    public static function pdo(): PDO
    {
        if (self::$pdo === null) {
            $dsn = sprintf(
                'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
                Config::get('db.host', 'localhost'),
                (int) Config::get('db.puerto', 3306),
                Config::get('db.nombre')
            );
            self::$pdo = new PDO($dsn, (string) Config::get('db.usuario'), (string) Config::get('db.clave'), [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
                PDO::ATTR_STRINGIFY_FETCHES  => false,
            ]);
            // Misma zona horaria en PHP y en MySQL, para que NOW() y date() coincidan
            self::$pdo->exec("SET time_zone = '" . date('P') . "'");
        }
        return self::$pdo;
    }

    /** Ejecuta una función dentro de una transacción y la revierte si falla. */
    public static function transaccion(callable $fn): mixed
    {
        $pdo = self::pdo();
        $pdo->beginTransaction();
        try {
            $resultado = $fn($pdo);
            $pdo->commit();
            return $resultado;
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }
}
