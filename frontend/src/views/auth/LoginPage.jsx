/* Vista: inicio de sesión con DNI y contraseña (Historia 2, RF-07). */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../controllers/AuthContext';
import { useToast } from '../../controllers/ToastContext';
import { Alerta, Boton, Campo, Input, erroresDe } from '../comunes/UI';
import MarcoApp from '../comunes/MarcoApp';

export default function LoginPage() {
  const { login, usuario, cargando } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const toast = useToast();
  const [dni, setDni] = useState('');
  const [password, setPassword] = useState('');
  const [ver, setVer] = useState(false);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const destino = (u) => {
    const volver = params.get('volver');
    if (u.debeCambiarPassword) return '/cambiar-password' + (volver ? '?volver=' + encodeURIComponent(volver) : '');
    if (volver && volver.startsWith('/') && !volver.startsWith('//')) return volver;
    return u.rol === 'administrador' ? '/admin' : '/mis-tramites';
  };

  useEffect(() => { if (!cargando && usuario) navigate(destino(usuario), { replace: true }); }, [cargando, usuario]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};
    if (!/^\d{8}$/.test(dni)) errs.dni = 'El DNI debe tener 8 dígitos.';
    if (!password) errs.password = 'Escribe tu contraseña.';
    setErrores(errs);
    if (Object.keys(errs).length) return;
    setEnviando(true);
    try {
      const u = await login(dni, password);
      toast(`Hola, ${u.nombres.split(' ')[0]}.`);
      navigate(destino(u), { replace: true });
    } catch (err) {
      setErrores(erroresDe(err));
      setError(err.message);
      setPassword('');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <MarcoApp ancho="max-w-md">
      <div className="tarjeta mt-4 sm:mt-10 sm:p-8">
        <div className="brand mb-6">
          <div className="seal" aria-hidden="true">MAHP</div>
          <div><b>IESP Manuel Antonio Hierro Pozo</b><span>Guía de trámites</span></div>
        </div>
        <h1 className="mb-1 text-3xl">Ingresa a tu cuenta</h1>
        <p className="mb-6 text-apagado">Guarda tus trámites y el avance de cada uno, y encuéntralos desde cualquier celular o computadora.</p>
        <form onSubmit={enviar} noValidate className="space-y-4">
          {error && <Alerta>{error}</Alerta>}
          <Campo label="DNI" error={errores.dni}>
            <Input
              id="dni" name="dni" inputMode="numeric" autoComplete="username" maxLength={8} placeholder="8 dígitos" autoFocus
              value={dni} error={errores.dni} onChange={(e) => setDni(e.target.value.replace(/\D/g, '').slice(0, 8))}
            />
          </Campo>
          <Campo label="Contraseña" error={errores.password}>
            <div className="relative">
              <Input
                id="password" name="password" type={ver ? 'text' : 'password'} autoComplete="current-password"
                value={password} error={errores.password} onChange={(e) => setPassword(e.target.value)} style={{ paddingRight: '5.5rem' }}
              />
              <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-transparent px-3 py-1 text-sm font-bold text-navy hover:bg-hundido" onClick={() => setVer((v) => !v)} aria-pressed={ver}>
                {ver ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </Campo>
          <Boton type="submit" className="w-full" cargando={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</Boton>
        </form>
        <p className="mt-6 text-sm text-apagado">
          ¿No tienes cuenta u olvidaste tu contraseña? Pide a la Unidad Administrativa que la cree o la restablezca. Llévate tu DNI.
        </p>
        <p className="mt-2 text-sm"><Link to="/" className="font-bold text-navy">← Volver a la guía</Link> <span className="text-apagado">(no necesitas cuenta para consultarla)</span></p>
      </div>
    </MarcoApp>
  );
}
