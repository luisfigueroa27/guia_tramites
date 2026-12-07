/* Vista: cambio de contraseña (obligatorio si es temporal, RF-08 y RF-09). */
import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../controllers/AuthContext';
import { useToast } from '../../controllers/ToastContext';
import { Alerta, Boton, Campo, Input, erroresDe } from '../comunes/UI';
import MarcoApp from '../comunes/MarcoApp';

export const reglaPassword = (p) => p.length >= 8 && /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(p) && /\d/.test(p);

export default function CambiarPasswordPage() {
  const { usuario, cargando, cambiarPassword, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const toast = useToast();
  const [f, setF] = useState({ actual: '', nueva: '', repetir: '' });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (cargando) return null;
  if (!usuario) return <Navigate to="/ingresar" replace />;
  const obligatorio = usuario.debeCambiarPassword;

  const enviar = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.actual) errs.actual = 'Escribe tu contraseña actual.';
    if (!reglaPassword(f.nueva)) errs.nueva = 'Usa al menos 8 caracteres, con letras y números.';
    if (f.nueva !== f.repetir) errs.repetir = 'Las contraseñas no coinciden.';
    setErrores(errs);
    setError('');
    if (Object.keys(errs).length) return;
    setEnviando(true);
    try {
      const u = await cambiarPassword(f.actual, f.nueva);
      toast('Contraseña actualizada.');
      const volver = params.get('volver');
      navigate(volver && volver.startsWith('/') && !volver.startsWith('//') ? volver : u.rol === 'administrador' ? '/admin' : '/mis-tramites', { replace: true });
    } catch (err) {
      setErrores(erroresDe(err));
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <MarcoApp ancho="max-w-md">
      <div className="tarjeta mt-4 sm:mt-10 sm:p-8">
        <span className="eyebrow">{usuario.nombres} {usuario.apellidos} · DNI {usuario.dni}</span>
        <h1 className="mb-1 mt-1 text-3xl">{obligatorio ? 'Crea tu contraseña' : 'Cambiar contraseña'}</h1>
        <p className="mb-6 text-apagado">
          {obligatorio ? 'Tu contraseña actual es temporal. Antes de continuar, elige una que solo tú conozcas.' : 'Al cambiarla se cerrarán tus sesiones en otros dispositivos.'}
        </p>
        <form onSubmit={enviar} noValidate className="space-y-4">
          {error && <Alerta>{error}</Alerta>}
          <Campo label={obligatorio ? 'Contraseña temporal' : 'Contraseña actual'} error={errores.actual}>
            <Input id="actual" type="password" autoComplete="current-password" value={f.actual} onChange={set('actual')} error={errores.actual} />
          </Campo>
          <Campo label="Nueva contraseña" error={errores.nueva} ayuda="Mínimo 8 caracteres, con letras y números. No uses tu DNI.">
            <Input id="nueva" type="password" autoComplete="new-password" value={f.nueva} onChange={set('nueva')} error={errores.nueva} />
          </Campo>
          <Campo label="Repite la nueva contraseña" error={errores.repetir}>
            <Input id="repetir" type="password" autoComplete="new-password" value={f.repetir} onChange={set('repetir')} error={errores.repetir} />
          </Campo>
          <Boton type="submit" className="w-full" cargando={enviando}>Guardar contraseña</Boton>
        </form>
        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          {!obligatorio && <Link to={usuario.rol === 'administrador' ? '/admin' : '/mis-tramites'} className="font-bold text-navy">← Volver</Link>}
          <button type="button" className="cursor-pointer bg-transparent p-0 font-bold text-apagado underline" onClick={async () => { await logout(); navigate('/'); }}>Cerrar sesión</button>
        </div>
      </div>
    </MarcoApp>
  );
}
