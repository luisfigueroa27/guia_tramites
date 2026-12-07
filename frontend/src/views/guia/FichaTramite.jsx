/* Vista: ficha de un trámite en la ventana flotante (showProc de v1).
   Con sesión y el trámite en "Mis trámites", el checklist se guarda en el servidor (RF-14). */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAcciones } from '../../controllers/AccionesGuia';
import { useAuth } from '../../controllers/AuthContext';
import { useGuia } from '../../controllers/GuiaContext';
import { useLista } from '../../controllers/ListaContext';
import { useSheet } from '../../controllers/SheetContext';
import { copiar, useToast } from '../../controllers/ToastContext';
import { addBusinessDays, daysLabel, money, norm } from '../../models/formato';
import { glossFor, inRoutes, needsFUT, related, reqsOf, stepsFor, summary } from '../../models/tramite';
import { BotonLista, Chip } from './Partes';

export default function FichaTramite({ code }) {
  const { catalogo } = useGuia();
  const { usuario } = useAuth();
  const lista = useLista();
  const acciones = useAcciones();
  const sheet = useSheet();
  const toast = useToast();
  const [marcasLocales, setMarcasLocales] = useState({});
  const p = catalogo.byCode[code];
  if (!p) return null;

  const { CATS, GLOSS, ROUTES } = catalogo;
  const isFree = p.cost === 0, m = p.mpa, reqs = reqsOf(p);
  const plazoNote = m && m.plazoDias !== p.days ? `Según el MPA, la atención toma ${daysLabel(m.plazoDias)}` : `Si inicias hoy: ${addBusinessDays(p.days)}`;
  const reg = lista.servidor ? lista.registroDe(code) : null;
  const guardado = reg && reg.estado !== 'cancelado';
  const marcado = (r, i) => (guardado ? reg.requisitosMarcados.includes(r) : !!marcasLocales[i]);
  const n = reqs.filter((r, i) => marcado(r, i)).length;

  const onCheck = async (r, i, checked) => {
    const total = reqs.length;
    const nuevoN = n + (checked ? 1 : -1);
    if (guardado) {
      const marcados = checked ? [...reg.requisitosMarcados.filter((x) => reqs.includes(x)), r] : reg.requisitosMarcados.filter((x) => x !== r && reqs.includes(x));
      const cambios = { requisitosMarcados: marcados };
      if (nuevoN === total && reg.estado === 'por_iniciar') cambios.estado = 'requisitos_listos';
      try { await lista.actualizarRegistro(reg.id, cambios); } catch (e) { toast(e.message); return; }
    } else {
      setMarcasLocales((s) => ({ ...s, [i]: checked }));
    }
    if (nuevoN === total) toast('¡Tienes todo! Ya puedes iniciar tu trámite.');
  };

  const rutas = inRoutes(p, ROUTES);
  const rel = related(p, catalogo);

  return (
    <>
      <div className="sheet-top"><span className="eyebrow">{CATS[p.cat].n} · <span className="mono">{p.code}</span></span><button className="x" data-close aria-label="Cerrar" onClick={sheet.close}>×</button></div>
      <h2 id="sheetTitle">{p.name}</h2>
      {m && <p className="lead">{m.descripcion}</p>}
      {m && m.nota && <div className="note"><b>El TUPA y el MPA no coinciden.</b> {m.nota} La guía muestra el monto del TUPA 2026; confírmalo en Caja antes de pagar.</div>}
      <div className="facts">
        <div className="fact"><span>Costo</span><b style={isFree ? { color: 'var(--free)' } : undefined}>{money(p.cost)}</b>{typeof p.cost === 'number' && p.cost > 0 && <small>{p.pct}% de la UIT</small>}</div>
        <div className="fact"><span>Plazo máximo</span><b>{daysLabel(p.days)}</b><small>{plazoNote}</small></div>
        <div className="fact"><span>Dónde empiezas</span><b><Chip start={p.start} /></b></div>
        <div className="fact"><span>Quién resuelve</span><b style={{ fontSize: '1rem' }}>{p.auth}</b></div>
      </div>
      <div className="block">
        <div className="section-head"><h3>Lo que debes llevar</h3><span className="eyebrow" id="reqCount">{n} de {reqs.length}</span></div>
        <div className="progress"><i id="reqBar" style={{ width: (reqs.length ? (n / reqs.length) * 100 : 0) + '%' }} /></div>
        <ul className="checklist">
          {reqs.map((r, i) => {
            const g = glossFor(r, GLOSS);
            return (
              <li key={i}><label><input type="checkbox" id={'req-' + i} data-req checked={marcado(r, i)} onChange={(e) => onCheck(r, i, e.target.checked)} /><span>{r}{g && <em>{g}</em>}</span></label></li>
            );
          })}
        </ul>
        {usuario && (guardado
          ? <p className="muted">Tus marcas se guardan en <Link to="/mis-tramites">Mis trámites</Link>.</p>
          : <p className="muted">Agrega este trámite a tu lista para guardar tus marcas en tu cuenta.</p>)}
      </div>
      <div className="block"><h3>Paso a paso</h3><ol className="steps">{stepsFor(p).map((s, i) => <li key={i}><div><b>{s[0]}</b><p>{s[1]}</p></div></li>)}</ol></div>
      {m && m.pasos.length > 0 && (
        <details className="flow-box">
          <summary><span><b>Cómo avanza tu trámite por dentro</b><small>{m.pasos.length} pasos según el Manual de Procesos (MPA), pág. {m.pagina}{norm(m.nombre) !== norm(p.name) ? ` · proceso «${m.nombre}»` : ''}</small></span></summary>
          <ol className="flow">{m.pasos.map(([who, what], i) => <li key={i}><span className="who">{who}</span><span>{what}</span></li>)}</ol>
        </details>
      )}
      {needsFUT(p) && (
        <div className="fut-cta"><div><b>Este trámite pide el FUT</b><span>Llénalo aquí, sin cuenta, y llévalo impreso y firmado.</span></div><button className="btn" data-fut={p.code} onClick={() => acciones.showFUT(p.code)}>Llenar FUT en línea</button></div>
      )}
      <div className="actions">
        <BotonLista code={p.code} onCambio={() => acciones.toggle(p.code)} />
        <button className="btn ghost" data-copy={p.code} onClick={() => copiar(summary(p), toast)}>Copiar resumen</button>
        {guardado && <Link className="btn ghost" to="/mis-tramites" style={{ textDecoration: 'none' }}>Ver en Mis trámites</Link>}
      </div>
      {rutas.length > 0 && (
        <div className="block"><h3>Forma parte de</h3><div className="related">
          {rutas.map(([r, i]) => <button key={r.id} data-route={i} onClick={() => acciones.showRoute(i)}><span>{r.t}</span><b>{r.c.length} trámites</b></button>)}
        </div></div>
      )}
      {rel.length > 0 && (
        <div className="block"><h3>También te puede servir</h3><div className="related">
          {rel.map((r) => <button key={r.code} data-code={r.code} onClick={() => acciones.showProc(r.code)}><span>{r.name}</span><b>{money(r.cost)}</b></button>)}
        </div></div>
      )}
    </>
  );
}
