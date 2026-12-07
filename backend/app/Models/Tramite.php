<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database;
use App\Core\HttpException;

/** Catálogo de trámites y sus requisitos. */
final class Tramite extends Model
{
    /** Requisitos agrupados por tramite_id: [id => [texto, …]]. */
    private static function requisitosDe(array $ids): array
    {
        if (!$ids) {
            return [];
        }
        $marcas = implode(',', array_fill(0, count($ids), '?'));
        $res = [];
        foreach (self::todos("SELECT tramite_id, descripcion FROM tramite_requisitos WHERE tramite_id IN ($marcas) ORDER BY tramite_id, orden, id", array_values($ids)) as $r) {
            $res[$r['tramite_id']][] = $r['descripcion'];
        }
        return $res;
    }

    private static function conRequisitos(array $filas): array
    {
        $req = self::requisitosDe(array_column($filas, 'id'));
        foreach ($filas as &$f) {
            $f['requisitos'] = $req[$f['id']] ?? [];
        }
        return $filas;
    }

    /** Trámites visibles en la guía pública. */
    public static function activos(): array
    {
        return self::conRequisitos(self::todos('SELECT * FROM tramites WHERE activo = 1 ORDER BY orden, id'));
    }

    public static function buscar(int $id): ?array
    {
        $f = self::uno('SELECT t.*, (SELECT COUNT(*) FROM registros r WHERE r.tramite_id = t.id) AS total_registros FROM tramites t WHERE t.id = ?', [$id]);
        return $f ? self::conRequisitos([$f])[0] : null;
    }

    public static function porCodigo(string $codigo): ?array
    {
        $f = self::uno('SELECT * FROM tramites WHERE codigo = ?', [$codigo]);
        return $f ? self::conRequisitos([$f])[0] : null;
    }

    /** Ids de trámites activos para una lista de códigos: [codigo => id]. */
    public static function idsActivosPorCodigo(array $codigos): array
    {
        if (!$codigos) {
            return [];
        }
        $marcas = implode(',', array_fill(0, count($codigos), '?'));
        $res = [];
        foreach (self::todos("SELECT id, codigo FROM tramites WHERE activo = 1 AND codigo IN ($marcas)", array_values($codigos)) as $f) {
            $res[$f['codigo']] = (int) $f['id'];
        }
        return $res;
    }

    /** Listado del panel con filtros y paginación. */
    public static function listar(array $f, int $pagina, int $porPagina): array
    {
        $where = ['1=1'];
        $p = [];
        if (($f['q'] ?? '') !== '') {
            $where[] = '(t.codigo LIKE ? OR t.nombre LIKE ?)';
            $p[] = self::like($f['q']);
            $p[] = self::like($f['q']);
        }
        if (($f['categoria'] ?? '') !== '') {
            $where[] = 't.categoria_id = ?';
            $p[] = $f['categoria'];
        }
        if (isset($f['activo']) && $f['activo'] !== '') {
            $where[] = 't.activo = ?';
            $p[] = (int) $f['activo'];
        }
        $w = implode(' AND ', $where);
        $total = (int) self::valor("SELECT COUNT(*) FROM tramites t WHERE $w", $p);
        [$lim, $off] = self::limites($pagina, $porPagina);
        $filas = self::todos(
            "SELECT t.*, c.nombre AS categoria_nombre,
                    (SELECT COUNT(*) FROM registros r WHERE r.tramite_id = t.id) AS total_registros
             FROM tramites t JOIN categorias c ON c.id = t.categoria_id
             WHERE $w ORDER BY t.orden, t.id LIMIT $lim OFFSET $off",
            $p
        );
        return ['filas' => self::conRequisitos($filas), 'total' => $total];
    }

    public static function existeCodigo(string $codigo): bool
    {
        return (bool) self::valor('SELECT 1 FROM tramites WHERE codigo = ?', [$codigo]);
    }

    /** Columnas comunes de crear/actualizar a partir de los datos ya validados. */
    private static function columnas(array $d): array
    {
        $costoNumero = is_int($d['costo']) || is_float($d['costo']) || (is_string($d['costo']) && is_numeric($d['costo']));
        return [
            'nombre'         => trim($d['nombre']),
            'categoria_id'   => $d['categoria'],
            'porcentaje_uit' => round((float) ($d['porcentajeUIT'] ?? 0), 3),
            'costo'          => $costoNumero ? round((float) $d['costo'], 2) : null,
            'costo_texto'    => $costoNumero ? null : trim((string) $d['costo']),
            'plazo_dias'     => (int) $d['plazoDias'],
            'inicio'         => trim($d['inicio']),
            'resuelve'       => trim($d['resuelve']),
            'solo_mpa'       => !empty($d['soloMpa']) ? 1 : 0,
            'activo'         => array_key_exists('activo', $d) ? (int) (bool) $d['activo'] : 1,
        ];
    }

    private static function guardarRequisitos(int $id, array $requisitos): void
    {
        self::ejecutar('DELETE FROM tramite_requisitos WHERE tramite_id = ?', [$id]);
        $st = self::db()->prepare('INSERT INTO tramite_requisitos (tramite_id, orden, descripcion) VALUES (?, ?, ?)');
        foreach (array_values($requisitos) as $i => $r) {
            $st->execute([$id, $i + 1, trim($r)]);
        }
    }

    public static function crear(array $d, int $usuarioId): int
    {
        return Database::transaccion(function () use ($d, $usuarioId) {
            $c = self::columnas($d) + ['codigo' => trim($d['codigo']), 'creado_por' => $usuarioId, 'actualizado_por' => $usuarioId];
            $c['orden'] = (int) self::valor('SELECT COALESCE(MAX(orden), 0) + 1 FROM tramites');
            $cols = implode(', ', array_keys($c));
            $marcas = implode(', ', array_fill(0, count($c), '?'));
            self::ejecutar("INSERT INTO tramites ($cols) VALUES ($marcas)", array_values($c));
            $id = self::ultimoId();
            self::guardarRequisitos($id, $d['requisitos'] ?? []);
            return $id;
        });
    }

    public static function actualizar(int $id, array $d, int $usuarioId): void
    {
        Database::transaccion(function () use ($id, $d, $usuarioId) {
            $c = self::columnas($d) + ['actualizado_por' => $usuarioId];
            $set = implode(', ', array_map(static fn ($k) => "$k = ?", array_keys($c)));
            self::ejecutar("UPDATE tramites SET $set WHERE id = ?", [...array_values($c), $id]);
            if (array_key_exists('requisitos', $d)) {
                self::guardarRequisitos($id, $d['requisitos'] ?? []);
            }
        });
    }

    /** Elimina el trámite si ningún estudiante lo sigue (RF-23). */
    public static function eliminar(int $id): void
    {
        $n = (int) self::valor('SELECT COUNT(*) FROM registros WHERE tramite_id = ?', [$id]);
        if ($n > 0) {
            throw HttpException::conflicto(
                "No se puede eliminar: $n " . ($n === 1 ? 'estudiante lo tiene' : 'estudiantes lo tienen') . ' en Mis trámites. Desactívalo para ocultarlo de la guía.',
                ['registros' => $n]
            );
        }
        self::ejecutar('DELETE FROM tramites WHERE id = ?', [$id]);
    }

    public static function contarPorActivo(): array
    {
        $res = ['1' => 0, '0' => 0];
        foreach (self::todos('SELECT activo, COUNT(*) n FROM tramites GROUP BY activo') as $f) {
            $res[(string) $f['activo']] = (int) $f['n'];
        }
        return $res;
    }
}
