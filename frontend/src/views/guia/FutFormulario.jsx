/* Vista: formulario del FUT (showFUT de v1). Campos no controlados, como en v1: los datos se leen al enviar.
   Con sesión, los datos personales vienen del perfil y "Recordar" los guarda en la cuenta (RF-19). */
import { useRef, useState } from 'react';
import { useAcciones } from '../../controllers/AccionesGuia';
import { useAuth } from '../../controllers/AuthContext';
import { useGuia } from '../../controllers/GuiaContext';
import { useSheet } from '../../controllers/SheetContext';
import { useToast } from '../../controllers/ToastContext';
import { daysLabel, money } from '../../models/formato';
import { CONDICIONES, PERSONAL, futDesdeUsuario, futForget, futLoad, futSaveLocal, futValidate, motivoDefault, perfilDesdeFut } from '../../models/fut';
import { docsFor, needsFUT } from '../../models/tramite';

export default function FutFormulario({ code, keep }) {
  const { catalogo } = useGuia();
  const { usuario, listo, actualizarPerfil } = useAuth();
  const acciones = useAcciones();
  const sheet = useSheet();
  const toast = useToast();
  const formRef = useRef(null);
  const errRef = useRef(null);
  const [errs, setErrs] = useState([]);
  const [bad, setBad] = useState({});
  const submitter = useRef('preview');

  const { byCode, PROC, PROGRAMAS, SEMESTRES } = catalogo;
  const p = byCode[code];
  const guardadoLocal = futLoad();
  const saved = keep || (listo ? { ...futDesdeUsuario(usuario), ...(guardadoLocal || {}) } : guardadoLocal || {});
  const v = (k) => (saved && saved[k]) || '';
  const docs = docsFor(p);

  const collect = () => {
    const f = formRef.current;
    const g = (id) => { const el = f.querySelector('#' + id); return el ? el.value.trim() : ''; };
    const d = {};
    [...PERSONAL, 'fut-motivo', 'fut-recibo', 'fut-monto', 'fut-folios', 'fut-tramite'].forEach((k) => { d[k] = g(k); });
    d.docs = [...f.querySelectorAll('[data-doc]')].filter((x) => x.checked).map((x) => x.dataset.doc);
    d.recordar = f.querySelector('#fut-recordar').checked;
    return d;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const d = collect();
    const r = futValidate(d);
    setBad(r.bad);
    if (r.errs.length) {
      setErrs(r.errs);
      setTimeout(() => errRef.current && errRef.current.scrollIntoView({ block: 'center' }), 0);
      return;
    }
    if (d.recordar) {
      const keepDatos = {};
      PERSONAL.forEach((k) => { keepDatos[k] = d[k]; });
      if (listo) {
        try { await actualizarPerfil(perfilDesdeFut(d)); futForget(); } catch (err) { toast(err.message); }
      } else futSaveLocal(keepDatos);
    } else futForget();
    acciones.showFUTPreview(d);
    if ((e.nativeEvent.submitter?.dataset.then || submitter.current) === 'print') setTimeout(acciones.futPrint, 150);
  };

  const onCambiarTramite = (e) => {
    const d = collect();
    acciones.futData.current = { ...d, 'fut-motivo': '' };
    acciones.showFUT(e.target.value, true);
  };

  const opts = PROC.filter(needsFUT);
  const inv = (id) => (bad[id] === undefined ? undefined : bad[id] ? 'true' : 'false');

  return (
    <>
      <div className="sheet-top"><span className="eyebrow">Formulario Único de Trámite</span><button className="x" data-close aria-label="Cerrar" onClick={sheet.close}>×</button></div>
      <h2 id="sheetTitle">Llena tu FUT</h2>
      <p className="fut-intro">No necesitas cuenta. Escribe tus datos, revisa la vista previa e imprímelo o guárdalo en PDF. Solo te faltará firmarlo y adjuntar los documentos.</p>
      <div className="note"><b>Modelo genérico:</b> este formato es una propuesta mientras el instituto aprueba su FUT oficial.</div>
      <form id="futForm" noValidate className="fut-form" ref={formRef} onSubmit={onSubmit}>
        <div className="err-box" id="futErr" hidden={!errs.length} ref={errRef}>
          <b>Revisa estos datos:</b><ul>{errs.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <fieldset><legend>1. Trámite que solicitas</legend>
          <label className="fld full"><span>Trámite</span>
            <select id="fut-tramite" defaultValue={p.code} onChange={onCambiarTramite}>
              {opts.map((x) => <option key={x.code} value={x.code}>{x.code} · {x.name}</option>)}
            </select>
          </label>
          <div className="fut-facts"><span>Costo: <b>{money(p.cost)}</b></span><span>Resuelve: <b>{p.auth}</b></span><span>Plazo: <b>{daysLabel(p.days)}</b></span></div>
        </fieldset>
        <fieldset><legend>2. Tus datos</legend>
          <div className="grid2">
            <label className="fld full"><span>Apellidos y nombres *</span><input id="fut-nombre" autoComplete="name" defaultValue={v('fut-nombre')} required aria-invalid={inv('fut-nombre')} /></label>
            <label className="fld"><span>DNI *</span><input id="fut-dni" inputMode="numeric" maxLength={8} defaultValue={v('fut-dni')} required aria-invalid={inv('fut-dni')} /></label>
            <label className="fld"><span>Condición *</span><select id="fut-condicion" defaultValue={saved['fut-condicion'] || 'Estudiante'}>{CONDICIONES.map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="fld"><span>Programa de estudios</span><select id="fut-programa" defaultValue={saved['fut-programa'] || ''}><option value="">— No corresponde —</option>{PROGRAMAS.map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="fld"><span>Semestre</span><select id="fut-semestre" defaultValue={saved['fut-semestre'] || ''}><option value="">—</option>{SEMESTRES.map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="fld"><span>Código de estudiante</span><input id="fut-codigo" defaultValue={v('fut-codigo')} /></label>
            <label className="fld"><span>Celular *</span><input id="fut-celular" inputMode="tel" maxLength={9} defaultValue={v('fut-celular')} required aria-invalid={inv('fut-celular')} /></label>
            <label className="fld full"><span>Correo electrónico</span><input id="fut-correo" type="email" autoComplete="email" defaultValue={v('fut-correo')} aria-invalid={inv('fut-correo')} /></label>
            <label className="fld full"><span>Domicilio *</span><input id="fut-domicilio" autoComplete="street-address" defaultValue={v('fut-domicilio')} required aria-invalid={inv('fut-domicilio')} /></label>
            <label className="fld full"><span>Distrito / provincia</span><input id="fut-distrito" defaultValue={v('fut-distrito') || 'Ayacucho, Huamanga'} /></label>
          </div>
        </fieldset>
        <fieldset><legend>3. Fundamentación del pedido *</legend>
          <label className="fld full"><span className="sr">Fundamentación</span><textarea id="fut-motivo" rows={5} required defaultValue={keep && keep['fut-motivo'] ? keep['fut-motivo'] : motivoDefault(p)} aria-invalid={inv('fut-motivo')} /></label>
        </fieldset>
        <fieldset><legend>4. Documentos que adjuntas</legend>
          {docs.length
            ? <ul className="checklist">{docs.map((d, i) => <li key={d}><label><input type="checkbox" id={'fut-doc-' + i} data-doc={d} defaultChecked /><span>{d}</span></label></li>)}</ul>
            : <p className="muted">Este trámite no pide otros documentos además del recibo.</p>}
          <div className="grid2">
            <label className="fld"><span>N° de recibo de pago</span><input id="fut-recibo" defaultValue={keep ? v('fut-recibo') : ''} placeholder="Te lo da Caja" /></label>
            <label className="fld"><span>Monto pagado</span><input id="fut-monto" defaultValue={typeof p.cost === 'number' ? money(p.cost) : p.cost} /></label>
            <label className="fld"><span>N° de folios</span><input id="fut-folios" inputMode="numeric" defaultValue={keep ? v('fut-folios') : ''} /></label>
          </div>
        </fieldset>
        <label className="remember">
          <input type="checkbox" id="fut-recordar" defaultChecked={listo ? true : !!guardadoLocal} />
          <span>{listo ? 'Guardar mis datos en mi cuenta para el próximo FUT.' : 'Recordar mis datos en este dispositivo para el próximo FUT. Se guardan solo en este navegador.'}</span>
        </label>
        <div className="actions sticky-actions">
          <button className="btn" type="submit" data-then="print" onClick={() => { submitter.current = 'print'; }}>🖨 Imprimir o guardar PDF</button>
          <button className="btn ghost" type="submit" data-then="preview" onClick={() => { submitter.current = 'preview'; }}>Ver vista previa</button>
          <button className="btn ghost" type="button" data-code={p.code} onClick={() => acciones.showProc(p.code)}>Volver a la ficha</button>
        </div>
      </form>
    </>
  );
}
