/* Controlador: avisos breves en la parte inferior (toast de v1). */
import { createContext, useCallback, useContext, useRef, useState } from 'react';

const Ctx = createContext(() => {});

export function ToastProvider({ children }) {
  const [t, setT] = useState({ msg: '', n: 0, visible: false });
  const timer = useRef();
  const toast = useCallback((msg) => {
    clearTimeout(timer.current);
    setT((prev) => ({ msg, n: prev.n + 1, visible: true }));
    timer.current = setTimeout(() => setT((prev) => ({ ...prev, visible: false })), 2400);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      {/* key cambia en cada aviso para reiniciar la animación, como el reflow forzado de v1 */}
      <div key={t.n} className={'toast' + (t.visible ? ' show' : '')} id="toast" role="status" aria-live="polite" hidden={!t.visible}>
        {t.msg}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);

export async function copiar(text, toast) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copiado. Pégalo en WhatsApp o en tus notas.');
  } catch {
    toast('No se pudo copiar automáticamente.');
  }
}
