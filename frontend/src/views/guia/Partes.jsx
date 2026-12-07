/* Vistas pequeñas reutilizadas por la guía. */
import { markSegments } from '../../models/buscador';
import { chipClass, daysLabel, money } from '../../models/formato';
import { useLista } from '../../controllers/ListaContext';

/** Texto con las palabras buscadas resaltadas en <mark> (mark() de v1). */
export function Marcado({ texto, ws }) {
  return markSegments(texto, ws).map(([t, on], i) => (on ? <mark key={i}>{t}</mark> : t));
}

export const Chip = ({ start }) => <span className={'chip ' + chipClass(start)}>{start}</span>;

/** Tarjeta de un trámite en el catálogo (itemHTML de v1). */
export function Item({ p, extra, ws, onOpen }) {
  const { has } = useLista();
  return (
    <button className={'item' + (extra ? ' ' + extra : '')} data-code={p.code} onClick={() => onOpen(p.code)}>
      <div style={{ minWidth: 0 }}>
        {extra === 'best' && <span className="tag">Recomendado</span>}
        <div className="name"><Marcado texto={p.name} ws={ws} /></div>
        <div className="meta">
          <span className="mono">{p.code}</span><Chip start={p.start} /><span>{daysLabel(p.days)}</span>
          {p.onlyMPA && <span className="badge-mpa" title="Proceso descrito en el Manual de Procesos Académicos; no figura en el TUPA">Solo MPA</span>}
          {has(p.code) && <span style={{ color: 'var(--caja)', fontWeight: 700 }}>✓ En tu lista</span>}
        </div>
      </div>
      <div className={'price ' + (p.cost === 0 ? 'free' : '')}>
        {money(p.cost)}
        {typeof p.cost === 'number' && p.cost > 0 && <small>{p.pct}% UIT</small>}
      </div>
    </button>
  );
}

/** Barra de páginas (paginate() de v1). */
export function Pager({ pg, onPage }) {
  if (pg.pages === 1) return null;
  const { cur, pages, nums, from, slice, total } = pg;
  return (
    <nav className="pager" aria-label="Páginas de resultados">
      <button className="pg" data-page={cur - 1} disabled={cur === 1} aria-label="Página anterior" onClick={() => onPage(cur - 1)}>‹ <span>Anterior</span></button>
      <div className="pg-nums">
        {nums.map((n, i) => (n === '…'
          ? <span key={'g' + i} className="pg-gap">…</span>
          : <button key={n} className="pg" data-page={n} aria-current={n === cur ? 'page' : undefined} aria-label={'Página ' + n} onClick={() => onPage(n)}>{n}</button>))}
      </div>
      <button className="pg" data-page={cur + 1} disabled={cur === pages} aria-label="Página siguiente" onClick={() => onPage(cur + 1)}><span>Siguiente</span> ›</button>
      <span className="pg-info">Mostrando {from + 1}–{from + slice.length} de {total}</span>
    </nav>
  );
}

/** Botón "Agregar a mi lista" / "✓ En mi lista" que funciona igual con o sin sesión. */
export function BotonLista({ code, className = 'btn', onCambio, children }) {
  const { has } = useLista();
  const en = has(code);
  return (
    <button className={className} data-toggle={code} aria-pressed={en} onClick={onCambio}>
      {children ? children(en) : (en ? '✓ En mi lista' : 'Agregar a mi lista')}
    </button>
  );
}
