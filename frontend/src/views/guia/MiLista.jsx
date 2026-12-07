/* Vista: "Mi lista de trámites" en la ventana flotante (showList de v1). */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAcciones } from '../../controllers/AccionesGuia';
import { useGuia } from '../../controllers/GuiaContext';
import { useLista } from '../../controllers/ListaContext';
import { useSheet } from '../../controllers/SheetContext';
import { copiar, useToast } from '../../controllers/ToastContext';
import { daysLabel, money } from '../../models/formato';
import { reqsOf, summary, totalCosto } from '../../models/tramite';

export default function MiLista() {
  const { catalogo } = useGuia();
  const lista = useLista();
  const acciones = useAcciones();
  const sheet = useSheet();
  const toast = useToast();
  const [marcas, setMarcas] = useState({});
  const items = lista.codes.map((c) => catalogo.byCode[c]).filter(Boolean);
  const total = totalCosto(items);
  const reqs = [...new Set(items.flatMap((p) => reqsOf(p).filter((r) => !/^recibo|comprobante/i.test(r))))];
  const maxDays = Math.max(0, ...items.map((p) => p.days));

  return (
    <>
      <div className="sheet-top"><span className="eyebrow">Planifica tu visita</span><button className="x" data-close aria-label="Cerrar" onClick={sheet.close}>×</button></div>
      <h2 id="sheetTitle">Mi lista de trámites</h2>
      {items.length ? (
        <>
          <div className="block">
            {items.map((p) => (
              <div className="row" key={p.code}>
                <span><span className="mono">{p.code}</span> {p.name}<br /><small style={{ color: 'var(--muted)' }}>{money(p.cost)} · {p.start}</small></span>
                <button data-toggle={p.code} onClick={() => acciones.toggle(p.code)}>Quitar</button>
              </div>
            ))}
            <div className="total"><span>Total a pagar en Caja</span><span>{money(total)}</span></div>
          </div>
          <div className="facts">
            <div className="fact"><span>Plazo más largo</span><b>{daysLabel(maxDays)}</b></div>
            <div className="fact"><span>Ventanillas</span><b style={{ fontSize: '1rem' }}>{[...new Set(items.map((p) => p.start))].join(', ')}</b></div>
          </div>
          <div className="block"><h3>Lleva todo en un solo viaje</h3><ul className="checklist">
            {reqs.map((r, i) => <li key={r}><label><input type="checkbox" id={'lreq-' + i} checked={!!marcas[r]} onChange={(e) => setMarcas((m) => ({ ...m, [r]: e.target.checked }))} /><span>{r}</span></label></li>)}
          </ul></div>
          <div className="actions">
            <button className="btn" data-copylist onClick={() => copiar('Mis trámites – IESP Hierro Pozo\n\n' + items.map(summary).join('\n\n') + `\n\nTotal: ${money(total)}`, toast)}>Copiar lista</button>
            {lista.servidor
              ? <Link className="btn ghost" to="/mis-tramites" style={{ textDecoration: 'none' }}>Ver el estado en Mis trámites</Link>
              : <button className="btn ghost" data-clearlist onClick={() => lista.clear()}>Vaciar</button>}
          </div>
        </>
      ) : (
        <div className="empty">Tu lista está vacía. Abre un trámite y elige “Agregar a mi lista” para sumar costos y juntar requisitos.</div>
      )}
    </>
  );
}
