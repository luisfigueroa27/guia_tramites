<?php
declare(strict_types=1);

namespace App\Core;

/** Error con código HTTP y mensaje para el usuario. El manejador global lo convierte en JSON. */
final class HttpException extends \RuntimeException
{
    public function __construct(public readonly int $status, string $mensaje, public readonly array $extra = [])
    {
        parent::__construct($mensaje);
    }

    public static function noAutenticado(string $m = 'Inicia sesión para continuar.'): self { return new self(401, $m); }
    public static function prohibido(string $m = 'No tienes permiso para esta acción.', array $extra = []): self { return new self(403, $m, $extra); }
    public static function noEncontrado(string $m = 'No encontrado.'): self { return new self(404, $m); }
    public static function conflicto(string $m, array $extra = []): self { return new self(409, $m, $extra); }
    public static function invalido(array $campos, string $m = 'Revisa los datos marcados.'): self { return new self(422, $m, ['campos' => $campos]); }
}
