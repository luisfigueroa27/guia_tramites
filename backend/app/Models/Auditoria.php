<?php
declare(strict_types=1);

namespace App\Models;

/** Rastro de acciones administrativas e inicios de sesión (RF-28). */
final class Auditoria extends Model
{
    public static function registrar(?int $usuarioId, string $accion, string $entidad, string|int|null $entidadId, ?array $detalle, string $ip): void
    {
        self::ejecutar(
            'INSERT INTO auditoria (usuario_id, accion, entidad, entidad_id, detalle, ip) VALUES (?, ?, ?, ?, ?, ?)',
            [$usuarioId, $accion, $entidad, $entidadId === null ? null : (string) $entidadId,
             $detalle === null ? null : json_encode($detalle, JSON_UNESCAPED_UNICODE), $ip]
        );
    }

    public static function listar(int $pagina, int $porPagina, array $f = []): array
    {
        $where = ['1=1'];
        $p = [];
        if (($f['entidad'] ?? '') !== '') {
            $where[] = 'a.entidad = ?';
            $p[] = $f['entidad'];
        }
        $w = implode(' AND ', $where);
        $total = (int) self::valor("SELECT COUNT(*) FROM auditoria a WHERE $w", $p);
        [$lim, $off] = self::limites($pagina, $porPagina);
        $filas = self::todos(
            "SELECT a.*, u.dni, u.nombres, u.apellidos FROM auditoria a LEFT JOIN usuarios u ON u.id = a.usuario_id
             WHERE $w ORDER BY a.id DESC LIMIT $lim OFFSET $off",
            $p
        );
        return ['filas' => $filas, 'total' => $total];
    }
}
