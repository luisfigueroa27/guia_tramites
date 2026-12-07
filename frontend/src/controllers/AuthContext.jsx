/* Controlador: sesión del usuario (Historia 2). */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { alErrorDeSesion } from '../services/api';
import { authService } from '../services/servicios';
import { useToast } from './ToastContext';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const usuarioRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const locRef = useRef(location);
  locRef.current = location;

  const fijar = useCallback((u) => { usuarioRef.current = u; setUsuario(u); }, []);

  useEffect(() => {
    authService.yo().then((r) => fijar(r.usuario)).catch(() => fijar(null)).finally(() => setCargando(false));
  }, [fijar]);

  // Si cualquier petición responde 401 o "debe cambiar contraseña", se actúa aquí una sola vez
  useEffect(() => alErrorDeSesion((err, ruta) => {
    if (err.codigo === 'DEBE_CAMBIAR_PASSWORD') {
      navigate('/cambiar-password', { replace: true });
      return;
    }
    if (err.status === 401 && usuarioRef.current && ruta !== '/auth/login') {
      fijar(null);
      toast('Tu sesión terminó. Vuelve a ingresar.');
      const { pathname } = locRef.current;
      if (pathname.startsWith('/admin') || pathname.startsWith('/mis-tramites')) {
        navigate('/ingresar?volver=' + encodeURIComponent(pathname), { replace: true });
      }
    }
  }), [navigate, fijar, toast]);

  const login = useCallback(async (dni, password) => {
    const r = await authService.login(dni, password);
    fijar(r.usuario);
    return r.usuario;
  }, [fijar]);

  const logout = useCallback(async () => {
    try { await authService.logout(); } catch { /* la cookie igual se descarta */ }
    fijar(null);
  }, [fijar]);

  const cambiarPassword = useCallback(async (actual, nueva) => {
    const r = await authService.cambiarPassword(actual, nueva);
    fijar(r.usuario);
    return r.usuario;
  }, [fijar]);

  const actualizarPerfil = useCallback(async (datos) => {
    const r = await authService.actualizarPerfil(datos);
    fijar(r.usuario);
    return r.usuario;
  }, [fijar]);

  const valor = useMemo(() => ({
    usuario, cargando, login, logout, cambiarPassword, actualizarPerfil,
    esAdmin: usuario?.rol === 'administrador',
    listo: !!usuario && !usuario.debeCambiarPassword,
  }), [usuario, cargando, login, logout, cambiarPassword, actualizarPerfil]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
