/* Controlador: acciones de la guía que abren la ventana flotante (showProc, showRoute, showList, showFUT de v1)
   y el estado del FUT en curso, incluida la impresión. */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useGuia } from './GuiaContext';
import { useLista } from './ListaContext';
import { useSheet } from './SheetContext';
import { useToast } from './ToastContext';
import FichaTramite from '../views/guia/FichaTramite';
import FichaRuta from '../views/guia/FichaRuta';
import MiLista from '../views/guia/MiLista';
import FutFormulario from '../views/guia/FutFormulario';
import FutVistaPrevia from '../views/guia/FutVistaPrevia';
import FutPapel from '../views/guia/FutPapel';
import { needsFUT } from '../models/tramite';

const Ctx = createContext(null);

export function AccionesProvider({ children }) {
  const sheet = useSheet();
  const { catalogo } = useGuia();
  const lista = useLista();
  const toast = useToast();
  const futData = useRef(null);
  const [imprimir, setImprimir] = useState(null);

  const showProc = useCallback((code) => {
    const p = catalogo?.byCode[code];
    if (!p) return;
    sheet.open(<FichaTramite key={'p' + code} code={code} />);
    sheet.setHash('#' + p.slug);
  }, [catalogo, sheet]);

  const showRoute = useCallback((i) => {
    const r = catalogo?.ROUTES[i];
    if (!r) return;
    sheet.open(<FichaRuta key={'r' + i} index={i} />);
    sheet.setHash('#ruta-' + r.id);
  }, [catalogo, sheet]);

  const showList = useCallback(() => sheet.open(<MiLista key="lista" />), [sheet]);

  /** keep = conservar lo que ya escribió (al cambiar de trámite o al corregir desde la vista previa). */
  const showFUT = useCallback((code, keep = false) => {
    const p = catalogo.byCode[code] || catalogo.PROC.find(needsFUT);
    sheet.open(<FutFormulario key={'f' + p.code + Date.now()} code={p.code} keep={keep ? futData.current : null} />, { wide: true });
  }, [catalogo, sheet]);

  const showFUTPreview = useCallback((d) => {
    futData.current = d;
    sheet.open(<FutVistaPrevia key={'v' + Date.now()} datos={d} />, { wide: true });
  }, [sheet]);

  const futPrint = useCallback(() => {
    const d = futData.current;
    if (!d) return;
    setImprimir({ ...d });
    // Espera a que el portal #futPrint se pinte antes de abrir la impresión
    setTimeout(() => {
      document.body.classList.add('print-fut');
      const done = () => { document.body.classList.remove('print-fut'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      try { window.print(); } catch { /* */ }
      setTimeout(() => { if (document.body.classList.contains('print-fut')) toast('Si no se abrió la impresión, usa la guía desde el navegador.'); }, 1500);
    }, 50);
  }, [toast]);

  /** Agrega o quita de la lista y avisa (data-toggle de v1). */
  const toggle = useCallback(async (code) => {
    try {
      const en = await lista.toggle(code);
      toast(en ? 'Agregado a tu lista' : 'Quitado de tu lista');
      return en;
    } catch (e) {
      toast(e.message || 'No se pudo actualizar tu lista.');
      return lista.has(code);
    }
  }, [lista, toast]);

  const valor = useMemo(() => ({
    showProc, showRoute, showList, showFUT, showFUTPreview, futPrint, toggle, futData,
  }), [showProc, showRoute, showList, showFUT, showFUTPreview, futPrint, toggle]);

  return (
    <Ctx.Provider value={valor}>
      {children}
      {imprimir && catalogo && createPortal(<div id="futPrint"><FutPapel datos={imprimir} catalogo={catalogo} /></div>, document.body)}
    </Ctx.Provider>
  );
}

export const useAcciones = () => useContext(Ctx);
