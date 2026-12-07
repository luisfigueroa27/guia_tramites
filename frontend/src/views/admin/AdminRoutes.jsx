/* Vista: estructura del panel de administración y sus rutas (Historias 4 y 5). */
import { NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from '../../controllers/AuthContext';
import MarcoApp from '../comunes/MarcoApp';
import { Boton } from '../comunes/UI';
import PanelPage from './PanelPage';
import TramitesPage from './TramitesPage';
import TramiteForm from './TramiteForm';
import UsuariosPage from './UsuariosPage';
import UsuarioForm from './UsuarioForm';
import RegistrosPage from './RegistrosPage';
import AuditoriaPage from './AuditoriaPage';

const SECCIONES = [
  ['/admin', 'Resumen', true],
  ['/admin/tramites', 'Trámites'],
  ['/admin/usuarios', 'Usuarios'],
  ['/admin/registros', 'Registros'],
  ['/admin/auditoria', 'Auditoría'],
];

export default function AdminRoutes() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <MarcoApp>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-linea pb-4">
        <div className="brand">
          <div className="seal" aria-hidden="true">MAHP</div>
          <div><b>Panel de administración</b><span>{usuario.nombres} {usuario.apellidos} · DNI {usuario.dni}</span></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <NavLink to="/" className="inline-flex items-center rounded-full bg-hundido px-4 py-2.5 text-sm font-bold text-tinta no-underline">Ver la guía</NavLink>
          <NavLink to="/cambiar-password" className="inline-flex items-center rounded-full bg-hundido px-4 py-2.5 text-sm font-bold text-tinta no-underline">Contraseña</NavLink>
          <Boton variante="fantasma" onClick={async () => { await logout(); navigate('/'); }}>Cerrar sesión</Boton>
        </div>
      </div>
      <nav aria-label="Secciones del panel" className="-mx-1 mb-6 flex gap-1 overflow-x-auto pb-1">
        {SECCIONES.map(([to, t, end]) => (
          <NavLink
            key={to} to={to} end={end}
            className={({ isActive }) => 'whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold no-underline ' + (isActive ? 'bg-navy text-fondo' : 'text-apagado hover:bg-hundido hover:text-tinta')}
          >{t}</NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<PanelPage />} />
        <Route path="tramites" element={<TramitesPage />} />
        <Route path="tramites/nuevo" element={<TramiteForm />} />
        <Route path="tramites/:id" element={<TramiteForm />} />
        <Route path="usuarios" element={<UsuariosPage />} />
        <Route path="usuarios/nuevo" element={<UsuarioForm />} />
        <Route path="usuarios/:id" element={<UsuarioForm />} />
        <Route path="registros" element={<RegistrosPage />} />
        <Route path="auditoria" element={<AuditoriaPage />} />
      </Routes>
    </MarcoApp>
  );
}
