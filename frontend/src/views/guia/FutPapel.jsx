/* Vista: hoja del FUT para la vista previa y la impresión (futPaper de v1). */
import { todayLong } from '../../models/formato';

const Celda = ({ l, v }) => <div className="fp-cell"><span>{l}</span><b>{v || ' '}</b></div>;

export default function FutPapel({ datos: d, catalogo }) {
  const p = catalogo.byCode[d['fut-tramite']];
  if (!p) return null;
  return (
    <div className="fut-paper">
      <div className="fp-head"><div className="fp-seal">MAHP</div><div><div className="fp-inst">INSTITUTO DE EDUCACIÓN SUPERIOR PÚBLICO<br />«MANUEL ANTONIO HIERRO POZO» – AYACUCHO</div><div className="fp-title">FORMULARIO ÚNICO DE TRÁMITE (FUT)</div></div><div className="fp-exp">N° de expediente<br /><span>(uso de Mesa de partes)</span></div></div>
      <div className="fp-sec">I. RESUMEN DE LA SOLICITUD</div>
      <div className="fp-grid"><Celda l="Trámite" v={p.name} /><Celda l="Código TUPA" v={p.code} /></div>
      <div className="fp-sec">II. DEPENDENCIA O AUTORIDAD A QUIEN SE DIRIGE</div>
      <div className="fp-grid"><Celda l="Señor(a)" v="Director(a) General del IESP «Manuel Antonio Hierro Pozo»" /><Celda l="Unidad que resuelve" v={p.auth} /></div>
      <div className="fp-sec">III. DATOS DEL SOLICITANTE</div>
      <div className="fp-grid">
        <Celda l="Apellidos y nombres" v={d['fut-nombre']} /><Celda l="DNI" v={d['fut-dni']} /><Celda l="Condición" v={d['fut-condicion']} />
        <Celda l="Programa de estudios" v={d['fut-programa']} /><Celda l="Semestre" v={d['fut-semestre']} /><Celda l="Código de estudiante" v={d['fut-codigo']} />
        <Celda l="Domicilio" v={d['fut-domicilio']} /><Celda l="Distrito / provincia" v={d['fut-distrito']} /><Celda l="Celular" v={d['fut-celular']} /><Celda l="Correo electrónico" v={d['fut-correo']} />
      </div>
      <div className="fp-sec">IV. FUNDAMENTACIÓN DEL PEDIDO</div>
      <div className="fp-text">{d['fut-motivo'].split('\n').map((l, i, a) => <span key={i}>{l}{i < a.length - 1 && <br />}</span>)}</div>
      <div className="fp-sec">V. DOCUMENTOS QUE SE ADJUNTAN</div>
      <ol className="fp-docs">{d.docs.map((x) => <li key={x}>{x}</li>)}<li>Recibo de pago N° {d['fut-recibo'] || '__________'} por {d['fut-monto']}</li></ol>
      <div className="fp-grid"><Celda l="N° de folios" v={d['fut-folios']} /><Celda l="Lugar y fecha" v={'Ayacucho, ' + todayLong()} /></div>
      <div className="fp-sign"><div><div className="fp-line" />Firma del solicitante</div><div><div className="fp-line" />DNI {d['fut-dni']}</div></div>
      <div className="fp-foot">Modelo genérico propuesto – pendiente de aprobación institucional. Generado en la Guía de Trámites.</div>
    </div>
  );
}
