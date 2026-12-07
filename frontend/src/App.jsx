/* Rutas de la aplicación y orden de los controladores (proveedores de contexto). */
import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AccionesProvider } from './controllers/AccionesGuia';
import { AuthProvider, useAuth } from './controllers/AuthContext';
import { GuiaProvider } from './controllers/GuiaContext';
import { ListaProvider } from './controllers/ListaContext';
import { SheetHost, SheetProvider, useSheet } from './controllers/SheetContext';
import { ToastProvider } from './controllers/ToastContext';
import GuiaPage from './views/guia/GuiaPage';

// Las pantallas nuevas se cargan solo cuando se usan, para que la guía pública siga siendo liviana
const LoginPage = lazy(() => import('./views/auth/LoginPage'));
const CambiarPasswordPage = lazy(() => import('./views/auth/CambiarPasswordPage'));
const MisTramitesPage = lazy(() => import('./views/estudiante/MisTramitesPage'));
const AdminRoutes = lazy(() => import('./views/admin/AdminRoutes'));

function Cargando() {
  return <div className="ui-nueva py-24 text-center text-apagado" role="status">Cargando…</div>;
}

/** Exige sesión (y rol). Mientras se consulta la sesión muestra "Cargando…". */
function Protegida({ rol, children }) {
  const { usuario, cargando } = useAuth();
  const location = useLocation();
  if (cargando) return <Cargando />;
  if (!usuario) return <Navigate to={'/ingresar?volver=' + encodeURIComponent(location.pathname)} replace />;
  if (usuario.debeCambiarPassword) return <Navigate to="/cambiar-password" replace />;
  if (rol && usuario.rol !== rol) return <Navigate to="/" replace />;
  return children;
}

/** Al salir de la guía se cierra la ventana flotante si quedó abierta. */
function CerrarSheetAlNavegar() {
  const { pathname } = useLocation();
  const sheet = useSheet();
  useEffect(() => { if (pathname !== '/') sheet.cerrarSinHistorial(); }, [pathname, sheet]);
  return null;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <GuiaProvider>
          <ListaProvider>
            <SheetProvider>
              <AccionesProvider>
                <CerrarSheetAlNavegar />
                <Suspense fallback={<Cargando />}>
                  <Routes>
                    <Route path="/" element={<GuiaPage />} />
                    <Route path="/ingresar" element={<LoginPage />} />
                    <Route path="/cambiar-password" element={<CambiarPasswordPage />} />
                    <Route path="/mis-tramites" element={<Protegida><MisTramitesPage /></Protegida>} />
                    <Route path="/admin/*" element={<Protegida rol="administrador"><AdminRoutes /></Protegida>} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
                <SheetHost />
              </AccionesProvider>
            </SheetProvider>
          </ListaProvider>
        </GuiaProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
