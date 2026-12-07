/* Vista: crear o editar una cuenta de estudiante o administrador; restablecer contraseña (RF-25, RF-26). */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../controllers/AuthContext';
import { useGuia } from '../../controllers/GuiaContext';
import { useToast } from '../../controllers/ToastContext';
import { CONDICIONES } from '../../models/fut';
import { adminService } from '../../services/servicios';
import { reglaPassword } from '../auth/CambiarPasswordPage';
import { Alerta, Boton, Campo, Encabezado, Input, Select, erroresDe } from '../comunes/UI';

const VACIO = { dni: '', nombres: '', apellidos: '', rol: 'estudiante', password: '', condicion: 'Estudiante', programa: '', semestre: '', codigoEstudiante: '', celular: '', email: '', activo: true };

/** Contraseña temporal legible para dictarla en ventanilla: 4 letras + 4 números. */
function generarTemporal() {
  const L = 'ABCDEFGHJKMNPQRSTUVWXYZ', a = new Uint32Array(8);
  crypto.getRandomValues(a);
  return [...a.slice(0, 4)].map((n) => L[n % L.length]).join('') + [...a.slice(4)].map((n) => n % 10).join('');
}

export default function UsuarioForm() {
  const { id } = useParams();
  const editando = !!id;
  const { usuario: yo } = useAuth();
  const { catalogo } = useGuia();
  const navigate = useNavigate();
  const toast = useToast();
  const [f, setF] = useState(editando ? null : { ...VACIO, password: generarTemporal() });
  const [info, setInfo] = useState(null);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [nuevaTemp, setNuevaTemp] = useState('');
  const [msgReset, setMsgReset] = useState('');

  useEffect(() => {
    if (!editando) return;
    adminService.usuario(id).then((u) => {
      setInfo(u);
      setF({ ...VACIO, ...Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v ?? ''])), password: '' });
    }).catch((e) => setError(e.message));
  }, [editando, id]);

  if (error && !f) return <Alerta>{error}</Alerta>;
  if (!f) return <p className="text-apagado">Cargando…</p>;
  const set = (k) => (e) => {
    setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
    setErrores((er) => (er[k] || (k === 'costoTexto' && er.costo) ? { ...er, [k === 'costoTexto' ? 'costo' : k]: undefined } : er));
  };
  const esYo = editando && Number(id) === yo.id;

  const guardar = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!editando && !/^\d{8}$/.test(f.dni)) e.dni = 'El DNI debe tener 8 dígitos.';
    if (f.nombres.trim().length < 2) e.nombres = 'Escribe los nombres.';
    if (f.apellidos.trim().length < 2) e.apellidos = 'Escribe los apellidos.';
    if (!editando && !reglaPassword(f.password)) e.password = 'Al menos 8 caracteres, con letras y números.';
    if (f.celular && !/^9\d{8}$/.test(f.celular)) e.celular = 'El celular debe tener 9 dígitos y empezar con 9.';
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) e.email = 'Revisa el correo electrónico.';
    setErrores(e);
    setError('');
    if (Object.keys(e).length) return;
    const cuerpo = {
      nombres: f.nombres.trim(), apellidos: f.apellidos.trim(), rol: f.rol, condicion: f.condicion, programa: f.programa, semestre: f.semestre,
      codigoEstudiante: f.codigoEstudiante, celular: f.celular, email: f.email,
    };
    setGuardando(true);
    try {
      if (editando) await adminService.actualizarUsuario(id, { ...cuerpo, activo: f.activo });
      else await adminService.crearUsuario({ ...cuerpo, dni: f.dni, password: f.password });
      toast(editando ? 'Usuario actualizado.' : `Cuenta creada. Entrégale su DNI ${f.dni} y la contraseña temporal.`);
      navigate('/admin/usuarios');
    } catch (err) {
      setErrores(erroresDe(err));
      setError(err.message);
    } finally { setGuardando(false); }
  };

  const restablecer = async () => {
    if (!reglaPassword(nuevaTemp)) { setMsgReset('Al menos 8 caracteres, con letras y números.'); return; }
    try {
      await adminService.restablecerPassword(id, nuevaTemp);
      setMsgReset(`Listo. Contraseña temporal: ${nuevaTemp}. Deberá cambiarla al ingresar; sus sesiones abiertas se cerraron.`);
      setNuevaTemp('');
    } catch (err) { setMsgReset(erroresDe(err).password || err.message); }
  };

  return (
    <form onSubmit={guardar} noValidate>
      <Encabezado eyebrow={editando ? `DNI ${f.dni}` : 'Cuentas'} titulo={editando ? 'Editar usuario' : 'Nuevo usuario'}>
        <Link to="/admin/usuarios" className="inline-flex items-center rounded-full bg-hundido px-4 py-2.5 text-sm font-bold text-tinta no-underline">Cancelar</Link>
        <Boton type="submit" cargando={guardando}>{editando ? 'Guardar cambios' : 'Crear cuenta'}</Boton>
      </Encabezado>
      {error && <div className="mb-4"><Alerta>{error}</Alerta></div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="tarjeta space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Campo label="DNI (usuario)" error={errores.dni} ayuda={editando ? 'No se puede cambiar.' : 'Con este número ingresará.'}>
              <Input name="dni" inputMode="numeric" maxLength={8} value={f.dni} disabled={editando} onChange={(e) => setF((x) => ({ ...x, dni: e.target.value.replace(/\D/g, '').slice(0, 8) }))} error={errores.dni} />
            </Campo>
            <Campo label="Nombres" error={errores.nombres}><Input name="nombres" value={f.nombres} onChange={set('nombres')} maxLength={100} error={errores.nombres} /></Campo>
            <Campo label="Apellidos" error={errores.apellidos}><Input name="apellidos" value={f.apellidos} onChange={set('apellidos')} maxLength={100} error={errores.apellidos} /></Campo>
          </div>
          <fieldset>
            <legend className="etiqueta">Tipo de cuenta</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {[['estudiante', 'Estudiante', 'Consulta la guía y sigue sus trámites.'], ['administrador', 'Administrador', 'Gestiona trámites, usuarios y registros.']].map(([v, t, d]) => (
                <label key={v} className={'flex cursor-pointer items-start gap-3 rounded-xl border p-3 ' + (f.rol === v ? 'border-navy bg-navy-suave' : 'border-linea')}>
                  <input type="radio" name="rol" value={v} checked={f.rol === v} onChange={set('rol')} disabled={esYo} className="mt-1" />
                  <span><b>{t}</b><br /><span className="text-sm text-apagado">{d}</span></span>
                </label>
              ))}
            </div>
            {esYo && <p className="mt-2 text-sm text-apagado">No puedes cambiar tu propio rol ni desactivarte.</p>}
            {errores.rol && <p className="error-campo">{errores.rol}</p>}
          </fieldset>
          {!editando && (
            <Campo label="Contraseña temporal" error={errores.password} ayuda="Entrégasela a la persona. Deberá cambiarla en su primer ingreso.">
              <div className="flex gap-2">
                <Input name="password" value={f.password} onChange={set('password')} maxLength={72} error={errores.password} className="campo mono" />
                <Boton type="button" variante="secundario" onClick={() => setF((x) => ({ ...x, password: generarTemporal() }))}>Generar otra</Boton>
              </div>
            </Campo>
          )}
          <h2 className="pt-2 text-xl">Datos para el FUT <span className="text-sm font-normal text-apagado">(opcionales)</span></h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="Condición"><Select value={f.condicion} onChange={set('condicion')}>{CONDICIONES.map((c) => <option key={c}>{c}</option>)}</Select></Campo>
            <Campo label="Programa de estudios">
              <Select value={f.programa} onChange={set('programa')}><option value="">— No corresponde —</option>{catalogo?.PROGRAMAS.map((p) => <option key={p}>{p}</option>)}</Select>
            </Campo>
            <Campo label="Semestre"><Select value={f.semestre} onChange={set('semestre')}><option value="">—</option>{catalogo?.SEMESTRES.map((s) => <option key={s}>{s}</option>)}</Select></Campo>
            <Campo label="Código de estudiante"><Input value={f.codigoEstudiante} onChange={set('codigoEstudiante')} maxLength={30} /></Campo>
            <Campo label="Celular" error={errores.celular}><Input inputMode="tel" maxLength={9} value={f.celular} onChange={set('celular')} error={errores.celular} /></Campo>
            <Campo label="Correo" error={errores.email}><Input type="email" value={f.email} onChange={set('email')} error={errores.email} /></Campo>
          </div>
        </section>

        {editando && (
          <aside className="space-y-6">
            <section className="tarjeta space-y-3">
              <h2 className="text-xl">Acceso</h2>
              <label className="flex items-start gap-3">
                <input type="checkbox" checked={f.activo} onChange={set('activo')} disabled={esYo} className="mt-1" />
                <span><b>Cuenta activa</b><br /><span className="text-sm text-apagado">Al desactivarla se cierran sus sesiones y ya no podrá ingresar.</span></span>
              </label>
              {info && <p className="text-sm text-apagado">Último ingreso: {info.ultimoAcceso || 'nunca'}</p>}
            </section>
            <section className="tarjeta space-y-3">
              <h2 className="text-xl">Restablecer contraseña</h2>
              <p className="text-sm text-apagado">Úsalo si la persona olvidó su contraseña. Tendrá que cambiarla al ingresar.</p>
              <div className="flex gap-2">
                <Input value={nuevaTemp} onChange={(e) => setNuevaTemp(e.target.value)} placeholder="Contraseña temporal" aria-label="Contraseña temporal" className="campo mono" />
                <Boton type="button" variante="secundario" onClick={() => setNuevaTemp(generarTemporal())}>Generar</Boton>
              </div>
              <Boton type="button" variante="secundario" onClick={restablecer} disabled={!nuevaTemp}>Restablecer</Boton>
              {msgReset && <Alerta tipo={msgReset.startsWith('Listo') ? 'ok' : 'error'}>{msgReset}</Alerta>}
            </section>
          </aside>
        )}
      </div>
    </form>
  );
}
