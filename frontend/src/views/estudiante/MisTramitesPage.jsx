/* Vista: "Mis trámites" del estudiante (Historia 3: RF-13 a RF-20). */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAcciones } from '../../controllers/AccionesGuia';
import { useAuth } from '../../controllers/AuthContext';
import { useGuia } from '../../controllers/GuiaContext';
import { useLista } from '../../controllers/ListaContext';
import { useToast } from '../../controllers/ToastContext';
import { daysLabel, fechaHora, fechaLarga, hoyISO, money } from '../../models/formato';
import { ESTADOS, avanceEstado, nombreEstado, siguientePaso } from '../../models/registro';
import { needsFUT, reqsOf } from '../../models/tramite';
import { registrosService } from '../../services/servicios';
import { Alerta, Boton, Campo, Confirmar, Encabezado, Input, PildoraEstado, Select, erroresDe } from '../comunes/UI';
import MarcoApp from '../comunes/MarcoApp';

function TarjetaRegistro({ reg }) {
  const { catalogo } = useGuia();
  const lista = useLista();
  const acciones = useAcciones();
  const navigate = useNavigate();
  const toast = useToast();
  const p = catalogo?.byCode[reg.tramite.codigo];
  const reqs = p ? reqsOf(p) : [];
  const marcados = reg.requisitosMarcados.filter((r) => reqs.includes(r));
  const [abierto, setAbierto] = useState(false);
  const [f, setF] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [historial, setHistorial] = useState(null);
  const [confirmarQuitar, setConfirmarQuitar] = useState(false);

  useEffect(() => {
    setF({ estado: reg.estado, nroRecibo: reg.nroRecibo || '', nroExpediente: reg.nroExpediente || '', fechaPresentacion: reg.fechaPresentacion || '', notas: reg.notas || '' });
  }, [reg]);

  useEffect(() => {
    if (abierto) registrosService.ver(reg.id).then((r) => setHistorial(r.historial)).catch(() => setHistorial([]));
  }, [abierto, reg.id, reg.estado, reg.actualizadoEn]);

  const marcar = async (r, checked) => {
    const nuevos = checked ? [...marcados, r] : marcados.filter((x) => x !== r);
    const cambios = { requisitosMarcados: nuevos };
    if (nuevos.length === reqs.length && reg.estado === 'por_iniciar') cambios.estado = 'requisitos_listos';
    try {
      await lista.actualizarRegistro(reg.id, cambios);
      if (nuevos.length === reqs.length) toast('¡Tienes todo! Ya puedes iniciar tu trámite.');
    } catch (e) { toast(e.message); }
  };

  const guardar = async (e) => {
    e.preventDefault();
    const errs = {};
    if (f.estado === 'presentado' && !f.nroExpediente.trim()) errs.nroExpediente = 'Anota el número de expediente que te dio Mesa de partes.';
    if (f.fechaPresentacion && f.fechaPresentacion > hoyISO()) errs.fechaPresentacion = 'La fecha no puede ser posterior a hoy.';
    setErrores(errs);
    if (Object.keys(errs).length) return;
    const cambios = { ...f, fechaPresentacion: f.fechaPresentacion || null };
    if (f.estado === 'presentado' && !f.fechaPresentacion) cambios.fechaPresentacion = hoyISO();
    setGuardando(true);
    try {
      await lista.actualizarRegistro(reg.id, cambios);
      toast('Cambios guardados.');
    } catch (err) {
      setErrores(erroresDe(err));
      toast(err.message);
    } finally { setGuardando(false); }
  };

  const quitar = async () => {
    try { await lista.quitarRegistro(reg.id); toast('Quitado de tu lista'); } catch (e) { toast(e.message); }
    setConfirmarQuitar(false);
  };

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const avance = avanceEstado(reg.estado);
  const sig = siguientePaso(reg);

  return (
    <article className="tarjeta" data-registro={reg.tramite.codigo}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2 text-sm text-apagado">
            <span className="mono">{reg.tramite.codigo}</span>
            <PildoraEstado estado={reg.estado} />
            {!reg.tramite.activo && <span className="pildora bg-hundido text-apagado">Ya no figura en la guía</span>}
          </div>
          <h2 className="text-xl">{reg.tramite.nombre}</h2>
          <p className="mt-1 text-sm text-apagado">
            {money(reg.tramite.costo)} · {daysLabel(reg.tramite.plazoDias)} · Empieza en {reg.tramite.inicio}
          </p>
        </div>
        <Boton variante="secundario" onClick={() => setAbierto((a) => !a)} aria-expanded={abierto}>{abierto ? 'Cerrar' : 'Actualizar'}</Boton>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-hundido" aria-hidden="true">
        <div className={'h-full rounded-full ' + (reg.estado === 'observado' ? 'bg-azafran' : 'bg-caja')} style={{ width: avance + '%' }} />
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-sm">
        <span className="text-apagado">Requisitos: <b className="text-tinta">{marcados.length} de {reqs.length}</b>{reg.nroExpediente && <> · Expediente <b className="text-tinta">{reg.nroExpediente}</b></>}</span>
        {reg.fechaEstimada && !['finalizado', 'cancelado'].includes(reg.estado) && <span className="text-apagado">Respuesta estimada: <b className="text-tinta">{fechaLarga(reg.fechaEstimada)}</b></span>}
      </div>
      {sig && <p className="mt-2 text-sm"><b>Siguiente paso:</b> {sig}</p>}
      {reg.observacion && <div className="mt-3"><Alerta tipo="aviso"><b>Observación de la oficina:</b> {reg.observacion}</Alerta></div>}

      {abierto && f && (
        <div className="mt-5 grid gap-6 border-t border-linea pt-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-lg">Lo que debes llevar</h3>
            {reqs.length ? (
              <ul className="checklist">
                {reqs.map((r, i) => (
                  <li key={r}><label><input type="checkbox" id={`r${reg.id}-${i}`} checked={marcados.includes(r)} onChange={(e) => marcar(r, e.target.checked)} /><span>{r}</span></label></li>
                ))}
              </ul>
            ) : <p className="text-sm text-apagado">Este trámite ya no está en la guía; sus requisitos no están disponibles.</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {p && <Boton variante="secundario" onClick={() => { navigate('/'); setTimeout(() => acciones.showProc(p.code), 50); }}>Ver ficha</Boton>}
              {p && needsFUT(p) && <Boton variante="secundario" onClick={() => { navigate('/'); setTimeout(() => acciones.showFUT(p.code), 50); }}>Llenar FUT</Boton>}
              <Boton variante="fantasma" onClick={() => setConfirmarQuitar(true)}>Quitar de mi lista</Boton>
            </div>
          </div>
          <form onSubmit={guardar} noValidate className="space-y-3">
            <h3 className="mb-2 text-lg">Avance del trámite</h3>
            <Campo label="Estado" ayuda={ESTADOS.find((x) => x.id === f.estado)?.ayuda}>
              <Select value={f.estado} onChange={set('estado')} name="estado">
                {ESTADOS.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
              </Select>
            </Campo>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo label="N° de recibo (Caja)" error={errores.nroRecibo}><Input value={f.nroRecibo} onChange={set('nroRecibo')} maxLength={40} name="nroRecibo" /></Campo>
              <Campo label="N° de expediente" error={errores.nroExpediente}><Input value={f.nroExpediente} onChange={set('nroExpediente')} maxLength={40} name="nroExpediente" error={errores.nroExpediente} /></Campo>
            </div>
            <Campo label="Fecha en que lo presentaste" error={errores.fechaPresentacion} ayuda="Con esta fecha calculamos cuándo deberías tener respuesta.">
              <Input type="date" value={f.fechaPresentacion} max={hoyISO()} onChange={set('fechaPresentacion')} name="fechaPresentacion" error={errores.fechaPresentacion} />
            </Campo>
            <Campo label="Mis notas" error={errores.notas}>
              <textarea className="campo" rows={3} maxLength={2000} value={f.notas} onChange={set('notas')} name="notas" placeholder="Ej.: me dijeron que regrese el lunes" />
            </Campo>
            <Boton type="submit" cargando={guardando}>Guardar cambios</Boton>
          </form>
          {historial && historial.length > 0 && (
            <div className="lg:col-span-2">
              <h3 className="mb-2 text-lg">Historial</h3>
              <ol className="space-y-1 text-sm">
                {historial.slice().reverse().map((h, i) => (
                  <li key={i} className="flex flex-wrap gap-x-2">
                    <span className="text-apagado">{fechaHora(h.creadoEn)}</span>
                    <span><b>{nombreEstado(h.estadoNuevo)}</b>{h.autorRol === 'administrador' && ' · por la oficina'}{h.comentario && <> — {h.comentario}</>}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
      <Confirmar
        abierto={confirmarQuitar} titulo="¿Quitar este trámite de tu lista?" textoConfirmar="Quitar" peligro
        onConfirmar={quitar} onCancelar={() => setConfirmarQuitar(false)}
      >
        Se borrará su avance, tus notas y su historial. Podrás agregarlo de nuevo desde la guía.
      </Confirmar>
    </article>
  );
}

function MisDatos() {
  const { usuario, actualizarPerfil } = useAuth();
  const { catalogo } = useGuia();
  const toast = useToast();
  const [f, setF] = useState(() => ({
    celular: usuario.celular || '', email: usuario.email || '', programa: usuario.programa || '', semestre: usuario.semestre || '',
    codigoEstudiante: usuario.codigoEstudiante || '', domicilio: usuario.domicilio || '', distrito: usuario.distrito || '',
  }));
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const guardar = async (e) => {
    e.preventDefault();
    const errs = {};
    if (f.celular && !/^9\d{8}$/.test(f.celular)) errs.celular = 'El celular debe tener 9 dígitos y empezar con 9.';
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) errs.email = 'Revisa el correo electrónico.';
    setErrores(errs);
    if (Object.keys(errs).length) return;
    setGuardando(true);
    try { await actualizarPerfil(f); toast('Tus datos se guardaron. Se usarán para llenar el FUT.'); }
    catch (err) { setErrores(erroresDe(err)); toast(err.message); }
    finally { setGuardando(false); }
  };
  return (
    <form onSubmit={guardar} noValidate className="tarjeta space-y-3">
      <h2 className="text-xl">Mis datos para el FUT</h2>
      <p className="text-sm text-apagado">{usuario.apellidos} {usuario.nombres} · DNI {usuario.dni}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo label="Celular" error={errores.celular}><Input inputMode="tel" maxLength={9} value={f.celular} onChange={set('celular')} error={errores.celular} /></Campo>
        <Campo label="Correo" error={errores.email}><Input type="email" value={f.email} onChange={set('email')} error={errores.email} /></Campo>
        <Campo label="Programa de estudios">
          <Select value={f.programa} onChange={set('programa')}><option value="">— No corresponde —</option>{catalogo?.PROGRAMAS.map((p) => <option key={p}>{p}</option>)}</Select>
        </Campo>
        <Campo label="Semestre">
          <Select value={f.semestre} onChange={set('semestre')}><option value="">—</option>{catalogo?.SEMESTRES.map((s) => <option key={s}>{s}</option>)}</Select>
        </Campo>
        <Campo label="Código de estudiante"><Input value={f.codigoEstudiante} onChange={set('codigoEstudiante')} maxLength={30} /></Campo>
        <Campo label="Distrito / provincia"><Input value={f.distrito} onChange={set('distrito')} maxLength={120} /></Campo>
        <Campo label="Domicilio" className="sm:col-span-2"><Input value={f.domicilio} onChange={set('domicilio')} maxLength={200} /></Campo>
      </div>
      <Boton type="submit" cargando={guardando}>Guardar mis datos</Boton>
    </form>
  );
}

export default function MisTramitesPage() {
  const { usuario, logout } = useAuth();
  const lista = useLista();
  const navigate = useNavigate();
  const [filtro, setFiltro] = useState('activos');
  const regs = lista.registros.filter((r) => (filtro === 'activos' ? !['finalizado', 'cancelado'].includes(r.estado) : filtro === 'cerrados' ? ['finalizado', 'cancelado'].includes(r.estado) : true));
  const pendientePago = lista.registros
    .filter((r) => ['por_iniciar', 'requisitos_listos'].includes(r.estado) && typeof r.tramite.costo === 'number')
    .reduce((a, r) => a + r.tramite.costo, 0);
  const enCurso = lista.registros.filter((r) => ['presentado', 'en_evaluacion', 'observado'].includes(r.estado)).length;

  return (
    <MarcoApp>
      <Encabezado eyebrow={`Hola, ${usuario.nombres}`} titulo="Mis trámites">
        <Link to="/" className="inline-flex items-center rounded-full bg-navy px-4 py-2.5 text-sm font-bold text-fondo no-underline">+ Agregar desde la guía</Link>
        <Link to="/cambiar-password" className="inline-flex items-center rounded-full bg-hundido px-4 py-2.5 text-sm font-bold text-tinta no-underline">Cambiar contraseña</Link>
        <Boton variante="fantasma" onClick={async () => { await logout(); navigate('/'); }}>Cerrar sesión</Boton>
      </Encabezado>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="fact rounded-2xl border border-linea"><span>En tu lista</span><b>{lista.registros.length}</b></div>
        <div className="fact rounded-2xl border border-linea"><span>Presentados, en espera</span><b>{enCurso}</b></div>
        <div className="fact rounded-2xl border border-linea"><span>Por pagar en Caja</span><b>{money(pendientePago) === 'Gratuito' ? 'S/ 0.00' : money(pendientePago)}</b></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-label="Mis trámites">
          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar">
            {[['activos', 'En curso'], ['cerrados', 'Finalizados y cancelados'], ['todos', 'Todos']].map(([k, t]) => (
              <button key={k} className="prof" aria-pressed={filtro === k} onClick={() => setFiltro(k)} style={{ padding: '8px 14px' }}><b style={{ fontSize: '.92rem' }}>{t}</b></button>
            ))}
          </div>
          {lista.cargandoRegistros && !lista.registros.length && <p className="text-apagado">Cargando tus trámites…</p>}
          {!lista.cargandoRegistros && !regs.length && (
            <div className="empty">
              {lista.registros.length ? 'No hay trámites en este filtro.' : <>Aún no tienes trámites guardados. Búscalos en la <Link to="/">guía</Link> y elige “Agregar a mi lista”.</>}
            </div>
          )}
          <div className="space-y-4">{regs.map((r) => <TarjetaRegistro key={r.id} reg={r} />)}</div>
        </section>
        <aside><MisDatos /></aside>
      </div>
    </MarcoApp>
  );
}
