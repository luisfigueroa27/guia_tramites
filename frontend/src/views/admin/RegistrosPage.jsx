/* Vista: seguimiento de los trámites de todos los estudiantes (RF-27). */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useToast } from '../../controllers/ToastContext';
import { fechaHora, fechaLarga, money } from '../../models/formato';
import { ESTADOS, nombreEstado } from '../../models/registro';
import { adminService } from '../../services/servicios';
import { Alerta, Boton, Campo, Encabezado, Input, Paginacion, PildoraEstado, Select, erroresDe } from '../comunes/UI';

function Detalle({ id, onCambio, onCerrar }) {
  const toast = useToast();
  const [r, setR] = useState(null);
  const [estado, setEstado] = useState('');
  const [obs, setObs] = useState('');
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  useEffect(() => { adminService.registro(id).then((d) => { setR(d); setEstado(d.estado); setObs(''); }); }, [id]);
  if (!r) return <div className="tarjeta text-apagado">Cargando…</div>;
  const guardar = async (e) => {
    e.preventDefault();
    if (['observado', 'cancelado'].includes(estado) && !obs.trim()) { setErrores({ observacion: 'Explica al estudiante qué debe corregir o por qué se cancela.' }); return; }
    setErrores({});
    setGuardando(true);
    try {
      const d = await adminService.actualizarRegistro(id, { estado, observacion: obs.trim() || null });
      setR(d); setObs(''); toast('Estado actualizado. El estudiante lo verá en Mis trámites.'); onCambio();
    } catch (err) { setErrores(erroresDe(err)); toast(err.message); }
    finally { setGuardando(false); }
  };
  return (
    <section className="tarjeta space-y-3" aria-label="Detalle del registro">
      <div className="flex items-start justify-between gap-2">
        <div><span className="eyebrow">{r.usuario.apellidos}, {r.usuario.nombres} · DNI {r.usuario.dni}</span><h2 className="mt-1 text-xl">{r.tramite.codigo} · {r.tramite.nombre}</h2></div>
        <Boton variante="fantasma" onClick={onCerrar} aria-label="Cerrar detalle">✕</Boton>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div><dt className="text-apagado">Estado</dt><dd className="m-0"><PildoraEstado estado={r.estado} /></dd></div>
        <div><dt className="text-apagado">Costo</dt><dd className="m-0">{money(r.tramite.costo)}</dd></div>
        <div><dt className="text-apagado">Recibo</dt><dd className="m-0 mono">{r.nroRecibo || '—'}</dd></div>
        <div><dt className="text-apagado">Expediente</dt><dd className="m-0 mono">{r.nroExpediente || '—'}</dd></div>
        <div><dt className="text-apagado">Presentado</dt><dd className="m-0">{r.fechaPresentacion ? fechaLarga(r.fechaPresentacion) : '—'}</dd></div>
        <div><dt className="text-apagado">Respuesta estimada</dt><dd className="m-0">{r.fechaEstimada ? fechaLarga(r.fechaEstimada) : '—'}</dd></div>
      </dl>
      {r.notas && <p className="text-sm"><b>Notas del estudiante:</b> {r.notas}</p>}
      <form onSubmit={guardar} className="space-y-3 border-t border-linea pt-3" noValidate>
        <Campo label="Nuevo estado"><Select value={estado} onChange={(e) => setEstado(e.target.value)}>{ESTADOS.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}</Select></Campo>
        <Campo label="Observación para el estudiante" error={errores.observacion} ayuda="Obligatoria si lo observas o cancelas.">
          <textarea className="campo" rows={3} maxLength={2000} value={obs} onChange={(e) => setObs(e.target.value)} aria-invalid={errores.observacion ? 'true' : undefined} />
        </Campo>
        <Boton type="submit" cargando={guardando}>Actualizar estado</Boton>
      </form>
      {r.historial?.length > 0 && (
        <div className="border-t border-linea pt-3">
          <h3 className="mb-2 text-base">Historial</h3>
          <ol className="space-y-1 text-sm">
            {r.historial.slice().reverse().map((h, i) => <li key={i}><span className="text-apagado">{fechaHora(h.creadoEn)}</span> · <b>{nombreEstado(h.estadoNuevo)}</b> · {h.autor || '—'}{h.comentario && <> — {h.comentario}</>}</li>)}
          </ol>
        </div>
      )}
    </section>
  );
}

export default function RegistrosPage() {
  const [params, setParams] = useSearchParams();
  const f = { q: params.get('q') || '', estado: params.get('estado') || '', tramite: params.get('tramite') || '', pagina: Number(params.get('pagina') || 1) };
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState(f.q);
  const [sel, setSel] = useState(null);

  const filtrar = (c) => {
    const n = { ...f, pagina: 1, ...c };
    const p = new URLSearchParams();
    Object.entries(n).forEach(([k, v]) => { if (v !== '' && !(k === 'pagina' && v === 1)) p.set(k, v); });
    setParams(p, { replace: true });
  };
  const traer = () => adminService.registros({ ...f, porPagina: 20 }).then(setDatos).catch((e) => setError(e.message));
  useEffect(() => { traer(); }, [params.toString()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => { if (q !== f.q) filtrar({ q }); }, 300); return () => clearTimeout(t); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Encabezado eyebrow="Seguimiento" titulo="Registros de estudiantes" />
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px_160px]">
        <Input type="search" placeholder="DNI, nombre o N° de expediente" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar registro" />
        <Select value={f.estado} onChange={(e) => filtrar({ estado: e.target.value })} aria-label="Estado">
          <option value="">Todos los estados</option>{ESTADOS.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
        </Select>
        <Input placeholder="Código TUPA" value={f.tramite} onChange={(e) => filtrar({ tramite: e.target.value.trim() })} aria-label="Código de trámite" />
      </div>
      {error && <Alerta>{error}</Alerta>}
      <div className={'grid gap-6 ' + (sel ? 'lg:grid-cols-[minmax(0,1fr)_400px]' : '')}>
        <div>
          {datos && (
            <div className="tarjeta overflow-x-auto p-0">
              <table className="tabla min-w-[640px]">
                <thead><tr><th>Estudiante</th><th>Trámite</th><th>Estado</th><th>Expediente</th><th>Actualizado</th></tr></thead>
                <tbody>
                  {datos.datos.map((r) => (
                    <tr key={r.id} onClick={() => setSel(r.id)} className={'cursor-pointer hover:bg-hundido ' + (sel === r.id ? 'bg-navy-suave' : '')}>
                      <td><button className="cursor-pointer bg-transparent p-0 text-left font-bold text-tinta" onClick={() => setSel(r.id)}>{r.usuario.apellidos}, {r.usuario.nombres}</button><div className="mono text-xs text-apagado">{r.usuario.dni}</div></td>
                      <td><span className="mono">{r.tramite.codigo}</span> {r.tramite.nombre}</td>
                      <td><PildoraEstado estado={r.estado} /></td>
                      <td className="mono">{r.nroExpediente || '—'}</td>
                      <td className="whitespace-nowrap text-apagado">{fechaHora(r.actualizadoEn)}</td>
                    </tr>
                  ))}
                  {!datos.datos.length && <tr><td colSpan={5} className="py-8 text-center text-apagado">No hay registros con esos filtros.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
          {datos && <Paginacion pagina={datos.pagina} paginas={datos.paginas} total={datos.total} onPagina={(n) => filtrar({ pagina: n })} />}
        </div>
        {sel && <Detalle id={sel} onCambio={traer} onCerrar={() => setSel(null)} />}
      </div>
    </>
  );
}
