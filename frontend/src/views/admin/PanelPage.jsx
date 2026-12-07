/* Vista: resumen del panel (RF-29) y valor de la UIT (RF-24). */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGuia } from '../../controllers/GuiaContext';
import { useToast } from '../../controllers/ToastContext';
import { soles } from '../../models/formato';
import { ESTADOS } from '../../models/registro';
import { adminService } from '../../services/servicios';
import { Alerta, Boton, Campo, Encabezado, Input, PildoraEstado, erroresDe } from '../comunes/UI';

export default function PanelPage() {
  const { cargar } = useGuia();
  const toast = useToast();
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  const [uit, setUit] = useState('');
  const [errUit, setErrUit] = useState('');
  const [guardando, setGuardando] = useState(false);

  const traer = () => adminService.resumen().then((d) => { setR(d); setUit(String(d.uit)); }).catch((e) => setError(e.message));
  useEffect(() => { traer(); }, []);

  const guardarUit = async (e) => {
    e.preventDefault();
    const v = Number(uit);
    if (!(v >= 1000 && v <= 100000)) { setErrUit('La UIT debe estar entre S/ 1,000 y S/ 100,000.'); return; }
    setErrUit('');
    setGuardando(true);
    try { await adminService.actualizarUit(v); toast('UIT actualizada.'); traer(); cargar(); }
    catch (err) { setErrUit(erroresDe(err).uit || err.message); }
    finally { setGuardando(false); }
  };

  if (error) return <Alerta>{error}</Alerta>;
  if (!r) return <p className="text-apagado">Cargando…</p>;
  const totalReg = Object.values(r.registrosPorEstado).reduce((a, b) => a + b, 0);

  return (
    <>
      <Encabezado eyebrow="Panel" titulo="Resumen" />
      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/admin/tramites?activo=1" className="fact rounded-2xl border border-linea no-underline"><span>Trámites publicados</span><b>{r.tramitesActivos}</b><small>{r.tramitesInactivos} desactivados</small></Link>
        <Link to="/admin/usuarios?rol=estudiante" className="fact rounded-2xl border border-linea no-underline"><span>Estudiantes activos</span><b>{r.estudiantes}</b></Link>
        <Link to="/admin/usuarios?rol=administrador" className="fact rounded-2xl border border-linea no-underline"><span>Administradores</span><b>{r.administradores}</b></Link>
        <Link to="/admin/registros" className="fact rounded-2xl border border-linea no-underline"><span>Trámites en seguimiento</span><b>{totalReg}</b><small>{r.registrosPorEstado.observado} observados</small></Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="tarjeta">
          <h2 className="mb-4 text-xl">Registros por estado</h2>
          <ul className="space-y-2">
            {ESTADOS.map((e) => {
              const n = r.registrosPorEstado[e.id] || 0;
              return (
                <li key={e.id}>
                  <Link to={'/admin/registros?estado=' + e.id} className="grid grid-cols-[150px_minmax(0,1fr)_40px] items-center gap-3 text-tinta no-underline">
                    <PildoraEstado estado={e.id} />
                    <span className="h-2.5 overflow-hidden rounded-full bg-hundido"><span className="block h-full rounded-full bg-navy" style={{ width: totalReg ? (n / totalReg) * 100 + '%' : 0 }} /></span>
                    <b className="text-right">{n}</b>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
        <form className="tarjeta space-y-3" onSubmit={guardarUit} noValidate>
          <h2 className="text-xl">Valor de la UIT</h2>
          <p className="text-sm text-apagado">Se usa para calcular el costo sugerido de los trámites a partir de su porcentaje. Vigente: <b className="text-tinta">{soles(Number(r.uit))}</b>.</p>
          <Campo label="Nueva UIT (S/)" error={errUit}><Input type="number" min="1000" step="50" value={uit} onChange={(e) => setUit(e.target.value)} error={errUit} /></Campo>
          <Boton type="submit" cargando={guardando}>Actualizar UIT</Boton>
          <p className="text-xs text-apagado">Cambiar la UIT no modifica los montos ya registrados de cada trámite: revísalos y actualízalos en “Trámites” según el TUPA vigente.</p>
        </form>
      </div>
    </>
  );
}
