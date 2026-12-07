<?php
declare(strict_types=1);

namespace App\Core;

/**
 * Validación de entrada para los controladores. Guarda el primer error de cada campo.
 *   (new Validator($datos))->requerido('dni')->regex('dni', '/^\d{8}$/', 'El DNI debe tener 8 dígitos')->validar();
 * Las reglas (salvo requerido) solo se aplican si el campo vino y no es null.
 */
final class Validator
{
    private array $errores = [];

    public function __construct(private array $datos) {}

    private function presente(string $c): bool
    {
        return array_key_exists($c, $this->datos) && $this->datos[$c] !== null && $this->datos[$c] !== '';
    }

    private function error(string $c, string $m): self
    {
        $this->errores[$c] ??= $m;
        return $this;
    }

    public function requerido(string $c, string $m = 'Este dato es obligatorio.'): self
    {
        $v = $this->datos[$c] ?? null;
        if ($v === null || (is_string($v) && trim($v) === '')) {
            return $this->error($c, $m);
        }
        return $this;
    }

    public function texto(string $c, int $min, int $max, ?string $m = null): self
    {
        if (!$this->presente($c)) {
            return $this;
        }
        $v = $this->datos[$c];
        if (!is_string($v)) {
            return $this->error($c, $m ?? 'Debe ser un texto.');
        }
        $n = mb_strlen(trim($v));
        if ($n < $min || $n > $max) {
            return $this->error($c, $m ?? ($min > 0 ? "Debe tener entre $min y $max caracteres." : "Máximo $max caracteres."));
        }
        return $this;
    }

    public function regex(string $c, string $patron, string $m): self
    {
        if ($this->presente($c) && (!is_string($this->datos[$c]) || !preg_match($patron, $this->datos[$c]))) {
            $this->error($c, $m);
        }
        return $this;
    }

    public function entero(string $c, int $min, int $max, ?string $m = null): self
    {
        if (!$this->presente($c)) {
            return $this;
        }
        $v = $this->datos[$c];
        if (filter_var($v, FILTER_VALIDATE_INT) === false || $v < $min || $v > $max) {
            $this->error($c, $m ?? "Debe ser un número entero entre $min y $max.");
        }
        return $this;
    }

    public function numero(string $c, float $min, float $max, ?string $m = null): self
    {
        if (!$this->presente($c)) {
            return $this;
        }
        $v = $this->datos[$c];
        if (!is_numeric($v) || $v < $min || $v > $max) {
            $this->error($c, $m ?? "Debe ser un número entre $min y $max.");
        }
        return $this;
    }

    public function enLista(string $c, array $opciones, ?string $m = null): self
    {
        if ($this->presente($c) && !in_array($this->datos[$c], $opciones, true)) {
            $this->error($c, $m ?? 'Valor no permitido.');
        }
        return $this;
    }

    public function booleano(string $c): self
    {
        if (array_key_exists($c, $this->datos) && !is_bool($this->datos[$c])) {
            $this->error($c, 'Debe ser verdadero o falso.');
        }
        return $this;
    }

    public function email(string $c): self
    {
        if ($this->presente($c) && (!is_string($this->datos[$c]) || !filter_var($this->datos[$c], FILTER_VALIDATE_EMAIL) || mb_strlen($this->datos[$c]) > 150)) {
            $this->error($c, 'Revisa el correo electrónico.');
        }
        return $this;
    }

    public function fecha(string $c, bool $noFutura = false): self
    {
        if (!$this->presente($c)) {
            return $this;
        }
        $v = $this->datos[$c];
        $d = is_string($v) ? \DateTimeImmutable::createFromFormat('!Y-m-d', $v) : false;
        if (!$d || $d->format('Y-m-d') !== $v) {
            return $this->error($c, 'Usa el formato AAAA-MM-DD.');
        }
        if ($noFutura && $d > new \DateTimeImmutable('today')) {
            $this->error($c, 'La fecha no puede ser posterior a hoy.');
        }
        return $this;
    }

    /** Lista de textos no vacíos. */
    public function listaTextos(string $c, int $maxItems, int $maxLargo): self
    {
        if (!array_key_exists($c, $this->datos) || $this->datos[$c] === null) {
            return $this;
        }
        $v = $this->datos[$c];
        if (!is_array($v) || !array_is_list($v) || count($v) > $maxItems) {
            return $this->error($c, "Debe ser una lista de hasta $maxItems elementos.");
        }
        foreach ($v as $item) {
            if (!is_string($item) || trim($item) === '' || mb_strlen($item) > $maxLargo) {
                return $this->error($c, "Cada elemento debe ser un texto de 1 a $maxLargo caracteres.");
            }
        }
        return $this;
    }

    public function password(string $c): self
    {
        if (!$this->presente($c)) {
            return $this;
        }
        $v = $this->datos[$c];
        if (!is_string($v) || strlen($v) < 8 || strlen($v) > 72 || !preg_match('/[A-Za-zÁÉÍÓÚáéíóúÑñ]/u', $v) || !preg_match('/\d/', $v)) {
            $this->error($c, 'La contraseña debe tener al menos 8 caracteres, con letras y números.');
        }
        return $this;
    }

    public function agregarError(string $c, string $m): self
    {
        return $this->error($c, $m);
    }

    /** Lanza 422 con los errores por campo, si hay alguno. */
    public function validar(): void
    {
        if ($this->errores) {
            throw HttpException::invalido($this->errores);
        }
    }
}
