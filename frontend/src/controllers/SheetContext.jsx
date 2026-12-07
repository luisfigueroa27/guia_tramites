/* Controlador: ventana flotante centrada (openSheet / closeSheet de v1).
   Las clases de animación se manejan directamente sobre el elemento, igual que en v1, para conservar
   exactamente las transiciones de estilos.css (is-open, is-closing, swap, wide, scrolled). */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

const Ctx = createContext(null);
const ContenidoCtx = createContext(null);
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const setBackground = (off) => ['.wrap', '#dock'].forEach((s) => { const el = document.querySelector(s); if (el) el.inert = off; });

export function SheetProvider({ children }) {
  const sheetRef = useRef(null);
  const scrimRef = useRef(null);
  const [contenido, setContenido] = useState(null);
  const [peticion, setPeticion] = useState(null); // {n, wide}
  const lastFocus = useRef(null);
  const closeTimer = useRef(null);
  const contador = useRef(0);

  const estaAbierta = () => {
    const s = sheetRef.current;
    return !!s && !s.hidden && !s.classList.contains('is-closing');
  };

  /** Abre la ventana (o cambia su contenido con un fundido si ya está abierta). */
  const open = useCallback((nodo, opts = {}) => {
    setContenido(nodo);
    setPeticion({ n: ++contador.current, wide: !!opts.wide });
  }, []);

  // Se aplica después de pintar el nuevo contenido, como el innerHTML seguido de clases de v1
  useLayoutEffect(() => {
    if (!peticion) return;
    const sheet = sheetRef.current, scrim = scrimRef.current;
    const wasOpen = estaAbierta();
    clearTimeout(closeTimer.current);
    sheet.scrollTop = 0;
    sheet.classList.toggle('wide', peticion.wide);
    sheet.classList.remove('scrolled', 'is-closing');
    if (wasOpen) {
      sheet.classList.remove('swap'); void sheet.offsetWidth; sheet.classList.add('swap');
    } else {
      lastFocus.current = document.activeElement;
      sheet.hidden = false; scrim.hidden = false;
      void sheet.offsetWidth; // fuerza el reflujo para que la animación de entrada se vea
      sheet.classList.add('is-open'); scrim.classList.add('is-open');
      scrim.classList.remove('is-closing');
      document.body.classList.add('modal-open'); setBackground(true);
      try { if (!(window.history.state && window.history.state.sheet)) window.history.pushState({ ...(window.history.state || {}), sheet: 1 }, '', window.location.href); } catch { /* */ }
    }
    setTimeout(() => { const x = sheet.querySelector('.x'); if (x) x.focus({ preventScroll: true }); }, 0);
  }, [peticion]);

  const finishClose = useCallback(() => {
    const sheet = sheetRef.current, scrim = scrimRef.current;
    if (!sheet) return;
    sheet.classList.remove('is-open', 'swap', 'wide', 'scrolled'); scrim.classList.remove('is-open');
    sheet.classList.add('is-closing'); scrim.classList.add('is-closing');
    document.body.classList.remove('modal-open'); setBackground(false);
    closeTimer.current = setTimeout(() => {
      sheet.hidden = true; scrim.hidden = true;
      sheet.classList.remove('is-closing'); scrim.classList.remove('is-closing');
      setContenido(null);
    }, reduceMotion() ? 0 : 220);
    const lf = lastFocus.current;
    if (lf && lf.focus && document.contains(lf)) lf.focus({ preventScroll: true });
  }, []);

  const close = useCallback(() => {
    if (!estaAbierta()) return;
    // Si abrimos una entrada en el historial, retrocedemos (así el botón Atrás del celular también cierra)
    if (window.history.state && window.history.state.sheet) { try { window.history.back(); return; } catch { /* */ } }
    finishClose();
    try { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); } catch { /* */ }
  }, [finishClose]);

  /** Cierra sin tocar el historial (al navegar a otra página de la app). */
  const cerrarSinHistorial = useCallback(() => { if (estaAbierta()) finishClose(); }, [finishClose]);

  useEffect(() => {
    const onPop = () => { if (estaAbierta()) finishClose(); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [finishClose]);

  // Escape cierra; Tab mantiene el foco dentro de la ventana
  useEffect(() => {
    const onKey = (e) => {
      if (!estaAbierta()) return;
      const sheet = sheetRef.current;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {
        const f = [...sheet.querySelectorAll('button,[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter((el) => !el.disabled && el.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!sheet.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [close]);

  /** Cambia la dirección (#slug, #ruta-id) sin crear otra entrada en el historial. */
  const setHash = useCallback((hash) => {
    try { window.history.replaceState(window.history.state, '', hash); } catch { /* */ }
  }, []);

  const valor = useMemo(() => ({ open, close, cerrarSinHistorial, isOpen: estaAbierta, setHash, _host: { sheetRef, scrimRef } }), [open, close, cerrarSinHistorial, setHash]);

  return (
    <Ctx.Provider value={valor}>
      <ContenidoCtx.Provider value={contenido}>{children}</ContenidoCtx.Provider>
    </Ctx.Provider>
  );
}

/** Dónde se dibuja la ventana: va dentro de todos los controladores para que su contenido pueda usarlos. */
export function SheetHost() {
  const { close, _host } = useContext(Ctx);
  const contenido = useContext(ContenidoCtx);
  return (
    <>
      <div className="scrim" id="scrim" ref={_host.scrimRef} hidden onClick={close} />
      <aside
        className="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" hidden ref={_host.sheetRef}
        onScroll={(e) => e.currentTarget.classList.toggle('scrolled', e.currentTarget.scrollTop > 4)}
      >
        {contenido}
      </aside>
    </>
  );
}

export const useSheet = () => useContext(Ctx);
