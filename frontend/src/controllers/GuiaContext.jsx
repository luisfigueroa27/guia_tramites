/* Controlador: datos de la guía y filtros del catálogo (estado "state" de app.js v1). */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { construirCatalogo } from '../models/catalogo';
import { guiaService } from '../services/servicios';

const Ctx = createContext(null);

/* Trámites por página: 3 en celular, 5 en laptop o escritorio */
export const PAGE_MOBILE = 3, PAGE_DESKTOP = 5;
export const mqMobile = typeof window !== 'undefined' ? window.matchMedia('(max-width:820px)') : { matches: false, addEventListener() {}, removeEventListener() {} };

export function GuiaProvider({ children }) {
  const [catalogo, setCatalogo] = useState(null);
  const [error, setError] = useState(null);
  const [filtros, setFiltros] = useState({ q: '', profile: 'todos', cat: 'all', page: 1, catsOpen: false, allRoutes: false, moreOpen: false });
  const [movil, setMovil] = useState(mqMobile.matches);

  const cargar = useCallback(() => {
    setError(null);
    return guiaService.obtener().then((d) => setCatalogo(construirCatalogo(d))).catch((e) => setError(e));
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  // Al pasar de celular a laptop (o al girar la pantalla) se recalcula la página para no perder el lugar
  useEffect(() => {
    const fn = (e) => {
      setMovil(e.matches);
      setFiltros((f) => {
        const first = (f.page - 1) * (e.matches ? PAGE_DESKTOP : PAGE_MOBILE);
        return { ...f, page: Math.floor(first / (e.matches ? PAGE_MOBILE : PAGE_DESKTOP)) + 1, catsOpen: false };
      });
    };
    mqMobile.addEventListener('change', fn);
    return () => mqMobile.removeEventListener('change', fn);
  }, []);

  const cambiar = useCallback((parcial) => setFiltros((f) => ({ ...f, ...(typeof parcial === 'function' ? parcial(f) : parcial) })), []);

  const valor = useMemo(() => ({
    catalogo, error, cargar, filtros, cambiar, pageSize: movil ? PAGE_MOBILE : PAGE_DESKTOP, movil,
  }), [catalogo, error, cargar, filtros, cambiar, movil]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export const useGuia = () => useContext(Ctx);
