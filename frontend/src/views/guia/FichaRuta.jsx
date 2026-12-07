/* Vista: ruta frecuente en la ventana flotante (showRoute de v1). */
import { useAcciones } from '../../controllers/AccionesGuia';
import { useGuia } from '../../controllers/GuiaContext';
import { useLista } from '../../controllers/ListaContext';
import { useSheet } from '../../controllers/SheetContext';
import { useToast } from '../../controllers/ToastContext';
import { daysLabel, money } from '../../models/formato';
import { MODOS, TIPOS, routeCost } from '../../models/rutas';
import { BotonLista, Chip } from './Partes';

function Opcion({ o }) {
  const { catalogo } = useGuia();
  const acciones = useAcciones();
  const p = catalogo.byCode[o.c];
  return (
    <div className="opt">
      {o.w && <span className="when">{o.w}</span>}
      <b>{p.name}</b>
      <span className="meta"><span className="mono">{p.code}</span><span>{money(p.cost)}</span><span>{daysLabel(p.days)}</span><Chip start={p.start} /></span>
      <span className="opt-actions">
        <button className="btn ghost sm" data-code={p.code} onClick={() => acciones.showProc(p.code)}>Ver ficha</button>
        <BotonLista code={p.code} className="btn ghost sm" onCambio={() => acciones.toggle(p.code)} />
      </span>
    </div>
  );
}

function Opciones({ e }) {
  return (
    <>
      {e.n && <p>{e.n}</p>}
      <div className="opts">{e.o.map((o) => <Opcion key={o.c} o={o} />)}</div>
    </>
  );
}

export default function FichaRuta({ index }) {
  const { catalogo } = useGuia();
  const lista = useLista();
  const acciones = useAcciones();
  const sheet = useSheet();
  const toast = useToast();
  const r = catalogo.ROUTES[index];
  if (!r) return null;
  const seq = r.k !== 'opciones';

  const agregarTodo = async () => {
    try { await lista.addMany(r.fijos); } catch (e) { toast(e.message); return; }
    acciones.showList();
  };

  return (
    <>
      <div className="sheet-top"><span className="eyebrow">Ruta frecuente · {TIPOS[r.k]}</span><button className="x" data-close aria-label="Cerrar" onClick={sheet.close}>×</button></div>
      <h2 id="sheetTitle">{r.t}</h2><p style={{ margin: 0, color: 'var(--muted)' }}>{r.d}</p>
      <div className="facts">
        <div className="fact"><span>Trámites</span><b>{r.c.length}</b></div>
        <div className="fact"><span>Costo estimado</span><b style={{ fontSize: '1rem' }}>{routeCost(r, catalogo.byCode)}</b></div>
      </div>
      {r.a && <div className="note"><b>Ten en cuenta:</b> {r.a}</div>}
      {seq
        ? <ol className="steps">{r.e.map((e, i) => <li key={i}><div><b>{e.t}</b>{MODOS[e.m] && <span className={'badge b-' + e.m}>{MODOS[e.m]}</span>}<Opciones e={e} /></div></li>)}</ol>
        : r.e.map((e, i) => <div className="block" key={i}><h3>{e.t}</h3><Opciones e={e} /></div>)}
      {!r.fijos.length
        ? <p className="muted">Elige lo que te corresponde y agrégalo a tu lista con el botón de cada trámite.</p>
        : <button className="btn" data-addall={index} onClick={agregarTodo}>{r.fijos.length === r.c.length ? 'Agregar toda la ruta a mi lista' : 'Agregar los pasos fijos a mi lista'}</button>}
    </>
  );
}
