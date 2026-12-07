/* Vistas comunes de las pantallas nuevas (Tailwind, con los colores de estilos.css). */
import { useEffect, useId, useRef } from 'react';
import { ESTADO } from '../../models/registro';

export function Campo({ label, error, ayuda, children, className = '' }) {
  return (
    <label className={'block ' + className}>
      <span className="etiqueta">{label}</span>
      {children}
      {ayuda && !error && <span className="mt-1 block text-xs text-apagado">{ayuda}</span>}
      {error && <span className="error-campo" role="alert">{error}</span>}
    </label>
  );
}

export function Input({ error, ...props }) {
  return <input className="campo" aria-invalid={error ? 'true' : undefined} {...props} />;
}

export function Select({ error, children, ...props }) {
  return <select className="campo" aria-invalid={error ? 'true' : undefined} {...props}>{children}</select>;
}

const VARIANTES = {
  primario: 'bg-navy text-fondo hover:opacity-90',
  secundario: 'bg-hundido text-tinta hover:bg-linea',
  peligro: 'bg-red-700 text-white hover:bg-red-800',
  fantasma: 'bg-transparent text-navy hover:bg-hundido',
};

export function Boton({ variante = 'primario', className = '', cargando, children, ...props }) {
  return (
    <button
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTES[variante]} ${className}`}
      disabled={cargando || props.disabled}
      {...props}
    >
      {cargando ? 'Guardando…' : children}
    </button>
  );
}

export function Alerta({ tipo = 'error', children }) {
  const c = tipo === 'error' ? 'border-red-300 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200'
    : tipo === 'ok' ? 'border-caja bg-caja-suave text-caja' : 'border-azafran bg-azafran-suave text-azafran-tinta';
  return <div className={`rounded-xl border px-4 py-3 text-sm ${c}`} role={tipo === 'error' ? 'alert' : 'status'}>{children}</div>;
}

const COLORES_ESTADO = {
  muted: 'bg-hundido text-apagado', navy: 'bg-navy-suave text-navy', caja: 'bg-caja-suave text-caja',
  mesa: 'bg-mesa-suave text-mesa', saffron: 'bg-azafran-suave text-azafran-tinta',
};

export function PildoraEstado({ estado }) {
  const e = ESTADO[estado];
  return <span className={'pildora ' + COLORES_ESTADO[e?.color || 'muted']}>{e?.nombre || estado}</span>;
}

export function Paginacion({ pagina, paginas, total, onPagina }) {
  if (paginas <= 1) return <p className="mt-3 text-sm text-apagado">{total} {total === 1 ? 'resultado' : 'resultados'}</p>;
  return (
    <nav className="mt-4 flex flex-wrap items-center gap-2 text-sm" aria-label="Páginas">
      <Boton variante="secundario" disabled={pagina <= 1} onClick={() => onPagina(pagina - 1)}>‹ Anterior</Boton>
      <span className="px-2 text-apagado">Página {pagina} de {paginas} · {total} resultados</span>
      <Boton variante="secundario" disabled={pagina >= paginas} onClick={() => onPagina(pagina + 1)}>Siguiente ›</Boton>
    </nav>
  );
}

/** Diálogo de confirmación accesible (sin window.confirm). */
export function Confirmar({ abierto, titulo, children, textoConfirmar = 'Confirmar', peligro, onConfirmar, onCancelar, cargando }) {
  const id = useId();
  const ref = useRef(null);
  useEffect(() => {
    if (!abierto) return undefined;
    const prev = document.activeElement;
    ref.current?.querySelector('button')?.focus();
    const esc = (e) => { if (e.key === 'Escape') onCancelar(); };
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('keydown', esc); prev?.focus?.(); };
  }, [abierto, onCancelar]);
  if (!abierto) return null;
  return (
    <div className="ui-nueva fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onCancelar}>
      <div ref={ref} role="alertdialog" aria-modal="true" aria-labelledby={id} className="tarjeta w-full max-w-md shadow-suave" onClick={(e) => e.stopPropagation()}>
        <h2 id={id} className="mb-2 text-xl">{titulo}</h2>
        <div className="mb-5 text-sm text-apagado">{children}</div>
        <div className="flex flex-wrap justify-end gap-2">
          <Boton variante="secundario" onClick={onCancelar}>Cancelar</Boton>
          <Boton variante={peligro ? 'peligro' : 'primario'} onClick={onConfirmar} cargando={cargando}>{textoConfirmar}</Boton>
        </div>
      </div>
    </div>
  );
}

/** Encabezado de página de las pantallas nuevas. */
export function Encabezado({ eyebrow, titulo, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1 className="mt-1 text-3xl sm:text-4xl">{titulo}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** Errores por campo de una ApiError (422/409). */
export const erroresDe = (e) => (e && e.campos) || {};
