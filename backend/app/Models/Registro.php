<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database;
use App\Core\HttpException;

/**
 * "Mis trámites": un registro por estudiante y trámite, con checklist, estado y su historial.
 * Los estados siguen el recorrido del MPA: Caja → Mesa de partes → unidad que evalúa → entrega (ver research.md, D8).
 */
final class Registro extends Model
{
    public const ESTADOS = ['por_iniciar', 'requisitos_listos', 'pagado', 'presentado', 'en_evaluacion', 'observado', 'finalizado', 'cancelado'];

    private const SELECT = 'SELECT r.*, t.codigo AS t_codigo, t.nombre AS t_nombre, t.costo AS t_costo, t.costo_texto AS t_costo_texto,
                                   t.plazo_dias AS t_plazo_dias, t.inicio AS t_inicio, t.resuelve AS t_resuelve, t.activo AS t_activo,
                                   u.dni AS u_dni, u.nombres AS u_nombres, u.apellidos AS u_apellidos
                            FROM registros r
                            JOIN tramites t ON t.id = r.tramite_id
                            JOIN usuarios u ON u.id = r.usuario_id';

    public static function deUsuario(int $usuarioId): array
    {
        return self::todos(self::SELECT . ' WHERE r.usuario_id = ? ORDER BY r.creado_en, r.id', [$usuarioId]);
    }

    /** Devuelve el registro solo si pertenece al usuario; si no, 404 (no revela que existe). */
    public static function delUsuario(int $id, int $usuarioId): array
    {
        return self::uno(self::SELECT . ' WHERE r.id = ? AND r.usuario_id = ?', [$id, $usuarioId])
            ?? throw HttpException::noEncontrado('Registro no encontrado.');
    }

    public static function buscar(int $id): ?array
    {
        return self::uno(self::SELECT . ' WHERE r.id = ?', [$id]);
    }

    public static function historial(int $registroId): array
    {
        return self::todos(
            "SELECT h.*, CONCAT(u.nombres, ' ', u.apellidos) AS autor, u.rol AS autor_rol
             FROM registro_historial h LEFT JOIN usuarios u ON u.id = h.usuario_id
             WHERE h.registro_id = ? ORDER BY h.creado_en, h.id",
            [$registroId]
        );
    }

    /**
     * Agrega un trámite a la lista del usuario. Si ya estaba, lo devuelve;
     * si estaba cancelado, lo reabre como "por iniciar".
     * @return array{0:int,1:bool} [id, creado]
     */
    public static function agregar(int $usuarioId, int $tramiteId): array
    {
        $existente = self::uno('SELECT id, estado FROM registros WHERE usuario_id = ? AND tramite_id = ?', [$usuarioId, $tramiteId]);
        if ($existente) {
            if ($existente['estado'] === 'cancelado') {
                self::actualizar((int) $existente['id'], ['estado' => 'por_iniciar'], $usuarioId, 'Reabierto desde la guía');
            }
            return [(int) $existente['id'], false];
        }
        return Database::transaccion(function () use ($usuarioId, $tramiteId) {
            self::ejecutar("INSERT INTO registros (usuario_id, tramite_id, requisitos_marcados) VALUES (?, ?, '[]')", [$usuarioId, $tramiteId]);
            $id = self::ultimoId();
            self::ejecutar("INSERT INTO registro_historial (registro_id, estado_anterior, estado_nuevo, usuario_id) VALUES (?, NULL, 'por_iniciar', ?)", [$id, $usuarioId]);
            return [$id, true];
        });
    }

    /**
     * Aplica cambios ya validados. Si cambia el estado, escribe el historial (RF-17).
     * $cambios usa nombres de la API: estado, requisitosMarcados, nroRecibo, nroExpediente, fechaPresentacion, notas, observacion.
     */
    public static function actualizar(int $id, array $cambios, int $autorId, ?string $comentario = null): void
    {
        $mapa = [
            'estado' => 'estado', 'nroRecibo' => 'nro_recibo', 'nroExpediente' => 'nro_expediente',
            'fechaPresentacion' => 'fecha_presentacion', 'notas' => 'notas', 'observacion' => 'observacion',
        ];
        Database::transaccion(function () use ($id, $cambios, $autorId, $comentario, $mapa) {
            $actual = self::uno('SELECT estado FROM registros WHERE id = ? FOR UPDATE', [$id]) ?? throw HttpException::noEncontrado('Registro no encontrado.');
            $c = [];
            foreach ($mapa as $api => $col) {
                if (array_key_exists($api, $cambios)) {
                    $v = $cambios[$api];
                    $c[$col] = is_string($v) ? (trim($v) === '' ? null : trim($v)) : $v;
                }
            }
            if (array_key_exists('requisitosMarcados', $cambios)) {
                $marcados = array_values(array_unique(array_map('trim', $cambios['requisitosMarcados'] ?? [])));
                $c['requisitos_marcados'] = json_encode($marcados, JSON_UNESCAPED_UNICODE);
            }
            if (!$c) {
                return;
            }
            $set = implode(', ', array_map(static fn ($k) => "$k = ?", array_keys($c)));
            self::ejecutar("UPDATE registros SET $set WHERE id = ?", [...array_values($c), $id]);
            if (isset($c['estado']) && $c['estado'] !== $actual['estado']) {
                self::ejecutar(
                    'INSERT INTO registro_historial (registro_id, estado_anterior, estado_nuevo, comentario, usuario_id) VALUES (?, ?, ?, ?, ?)',
                    [$id, $actual['estado'], $c['estado'], $comentario, $autorId]
                );
            }
        });
    }

    public static function eliminar(int $id): void
    {
        self::ejecutar('DELETE FROM registros WHERE id = ?', [$id]);
    }

    public static function listarAdmin(array $f, int $pagina, int $porPagina): array
    {
        $where = ['1=1'];
        $p = [];
        if (($f['q'] ?? '') !== '') {
            $where[] = "(u.dni LIKE ? OR CONCAT(u.nombres, ' ', u.apellidos) LIKE ? OR r.nro_expediente LIKE ?)";
            array_push($p, self::like($f['q']), self::like($f['q']), self::like($f['q']));
        }
        if (in_array($f['estado'] ?? '', self::ESTADOS, true)) {
            $where[] = 'r.estado = ?';
            $p[] = $f['estado'];
        }
        if (($f['tramite'] ?? '') !== '') {
            $where[] = 't.codigo = ?';
            $p[] = $f['tramite'];
        }
        $w = implode(' AND ', $where);
        $total = (int) self::valor("SELECT COUNT(*) FROM registros r JOIN tramites t ON t.id = r.tramite_id JOIN usuarios u ON u.id = r.usuario_id WHERE $w", $p);
        [$lim, $off] = self::limites($pagina, $porPagina);
        $filas = self::todos(self::SELECT . " WHERE $w ORDER BY r.actualizado_en DESC, r.id DESC LIMIT $lim OFFSET $off", $p);
        return ['filas' => $filas, 'total' => $total];
    }

    public static function contarPorEstado(): array
    {
        $res = array_fill_keys(self::ESTADOS, 0);
        foreach (self::todos('SELECT estado, COUNT(*) n FROM registros GROUP BY estado') as $f) {
            $res[$f['estado']] = (int) $f['n'];
        }
        return $res;
    }

    /** Suma días hábiles (lunes a viernes) a una fecha. No descuenta feriados, igual que la guía. */
    public static function sumarDiasHabiles(string $fecha, int $dias): string
    {
        $d = new \DateTimeImmutable($fecha);
        $k = 0;
        while ($k < $dias) {
            $d = $d->modify('+1 day');
            if ((int) $d->format('N') <= 5) {
                $k++;
            }
        }
        return $d->format('Y-m-d');
    }
}
