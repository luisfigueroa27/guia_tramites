/* Controlador: "Mi lista".
   Sin sesión: se guarda en el navegador (localStorage "mahp-lista"), igual que v1 (RF-05).
   Con sesión: la lista son los registros del servidor (RF-13) y la lista local se importa al ingresar (RF-18). */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { registrosService } from '../services/servicios';
import { useAuth } from './AuthContext';
import { useGuia } from './GuiaContext';
import { useToast } from './ToastContext';

const Ctx = createContext(null);
const KEY = 'mahp-lista';

function leerLocal() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
function guardarLocal(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* sin almacenamiento */ }
}

export function ListaProvider({ children }) {
  const { listo } = useAuth();
  const { catalogo } = useGuia();
  const toast = useToast();
  const [local, setLocal] = useState(leerLocal);
  const [registros, setRegistros] = useState([]);
  const [cargandoRegistros, setCargandoRegistros] = useState(false);
  const servidor = listo;

  // Al iniciar sesión: importa la lista del navegador y carga los registros
  useEffect(() => {
    if (!servidor) { setRegistros([]); setLocal(leerLocal()); return; }
    let vivo = true;
    setCargandoRegistros(true);
    const pendientes = leerLocal();
    const peticion = pendientes.length ? registrosService.importar(pendientes) : registrosService.listar();
    peticion.then((lista) => {
      if (!vivo) return;
      setRegistros(lista);
      if (pendientes.length) {
        guardarLocal([]);
        setLocal([]);
        toast(`Guardamos en tu cuenta ${pendientes.length === 1 ? 'el trámite' : `los ${pendientes.length} trámites`} de tu lista.`);
      }
    }).catch(() => {}).finally(() => vivo && setCargandoRegistros(false));
    return () => { vivo = false; };
  }, [servidor, toast]);

  const byCode = catalogo?.byCode;
  const codes = useMemo(() => {
    if (servidor) return registros.filter((r) => r.estado !== 'cancelado').map((r) => r.tramite.codigo).filter((c) => !byCode || byCode[c]);
    return byCode ? local.filter((c) => byCode[c]) : local;
  }, [servidor, registros, local, byCode]);

  const registroDe = useCallback((code) => registros.find((r) => r.tramite.codigo === code) || null, [registros]);

  const reemplazar = useCallback((reg) => setRegistros((rs) => {
    const i = rs.findIndex((r) => r.id === reg.id);
    if (i < 0) return [...rs, reg];
    const copia = rs.slice();
    copia[i] = { ...rs[i], ...reg };
    return copia;
  }), []);

  /** Agrega o quita un trámite. Devuelve true si quedó en la lista. */
  const toggle = useCallback(async (code) => {
    if (!servidor) {
      const next = local.includes(code) ? local.filter((c) => c !== code) : [...local, code];
      guardarLocal(next);
      setLocal(next);
      return next.includes(code);
    }
    const reg = registros.find((r) => r.tramite.codigo === code);
    if (reg && reg.estado !== 'cancelado') {
      await registrosService.quitar(reg.id);
      setRegistros((rs) => rs.filter((r) => r.id !== reg.id));
      return false;
    }
    reemplazar(await registrosService.agregar(code));
    return true;
  }, [servidor, local, registros, reemplazar]);

  const addMany = useCallback(async (cs) => {
    if (!servidor) {
      const next = [...local];
      cs.forEach((c) => { if (!next.includes(c)) next.push(c); });
      guardarLocal(next);
      setLocal(next);
      return;
    }
    setRegistros(await registrosService.importar(cs));
  }, [servidor, local]);

  const clear = useCallback(() => { guardarLocal([]); setLocal([]); }, []);

  /** Guarda cambios de un registro. Se reflejan al instante (optimista) y se revierten si el servidor falla. */
  const actualizarRegistro = useCallback(async (id, cambios) => {
    let anterior = null;
    setRegistros((rs) => rs.map((r) => {
      if (r.id !== id) return r;
      anterior = r;
      return { ...r, ...cambios };
    }));
    try {
      const reg = await registrosService.actualizar(id, cambios);
      reemplazar(reg);
      return reg;
    } catch (e) {
      if (anterior) reemplazar(anterior);
      throw e;
    }
  }, [reemplazar]);

  const quitarRegistro = useCallback(async (id) => {
    await registrosService.quitar(id);
    setRegistros((rs) => rs.filter((r) => r.id !== id));
  }, []);

  const recargar = useCallback(async () => {
    if (servidor) setRegistros(await registrosService.listar());
  }, [servidor]);

  const valor = useMemo(() => ({
    servidor, codes, has: (c) => codes.includes(c), toggle, addMany, clear,
    registros, registroDe, actualizarRegistro, quitarRegistro, recargar, reemplazar, cargandoRegistros,
  }), [servidor, codes, toggle, addMany, clear, registros, registroDe, actualizarRegistro, quitarRegistro, recargar, reemplazar, cargandoRegistros]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export const useLista = () => useContext(Ctx);
