/* Vista: vista previa del FUT (showFUTPreview de v1). */
import { useAcciones } from '../../controllers/AccionesGuia';
import { useGuia } from '../../controllers/GuiaContext';
import { useSheet } from '../../controllers/SheetContext';
import { copiar, useToast } from '../../controllers/ToastContext';
import { futText } from '../../models/fut';
import FutPapel from './FutPapel';

export default function FutVistaPrevia({ datos }) {
  const { catalogo } = useGuia();
  const acciones = useAcciones();
  const sheet = useSheet();
  const toast = useToast();
  return (
    <>
      <div className="sheet-top"><span className="eyebrow">Vista previa del FUT</span><button className="x" data-close aria-label="Cerrar" onClick={sheet.close}>×</button></div>
      <h2 id="sheetTitle">Revisa tu FUT</h2>
      <div className="fut-scroll"><FutPapel datos={datos} catalogo={catalogo} /></div>
      <div className="actions sticky-actions">
        <button className="btn" data-futprint onClick={acciones.futPrint}>🖨 Imprimir o guardar PDF</button>
        <button className="btn ghost" data-futcopy onClick={() => copiar(futText(datos, catalogo.byCode[datos['fut-tramite']]), toast)}>Copiar texto</button>
        <button className="btn ghost" data-futedit onClick={() => acciones.showFUT(datos['fut-tramite'], true)}>Corregir datos</button>
      </div>
      <p className="muted">Si la ventana de impresión no se abre (por ejemplo, dentro de una vista previa), abre la guía en el navegador o en la web del instituto. Imprímelo, fírmalo y preséntalo en Mesa de partes con tus documentos.</p>
    </>
  );
}
