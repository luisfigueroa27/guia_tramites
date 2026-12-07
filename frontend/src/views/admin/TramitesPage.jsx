/* Vista: listado de trámites del panel (RF-21) con eliminación (RF-23). */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useGuia } from '../../controllers/GuiaContext';
import { useToast } from '../../controllers/ToastContext';
import { daysLabel, money } from '../../models/formato';
import { adminService } from '../../services/servicios';
import { Alerta, Boton, Confirmar, Encabezado, Input, Paginacion, Select } from '../comunes/UI';

export default function TramitesPage() {
  const { catalogo, cargar } = useGuia();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const f = { q: params.get('q') || '', categoria: params.get('categoria') || '', activo: params.get('activo') ?? '', pagina: Number(params.get('pagina') || 1) };
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState(f.q);
  const [borrar, setBorrar] = useState(null);
  const [borrando, setBorrando] = useState(false);

  const filtrar = (cambios) => {
    const n = { ...f, pagina: 1, ...cambios };
    const p = new URLSearchParams();
    Object.entries(n).forEach(([k, v]) => { if (v !== '' && !(k === 'pagina' && v === 1)) p.set(k, v); });
    setParams(p, { replace: true });
  };

  const traer = () => adminService.tramites({ ...f, porPagina: 20 }).then(setDatos).catch((e) => setError(e.message));
  useEffect(() => { traer(); }, [params.toString()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => { if (q !== f.q) filtrar({ q }); }, 300); return () => clearTimeout(t); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const eliminar = async () => {
    setBorrando(true);
    try {
      await adminService.eliminarTramite(borrar.id);
      toast('Trámite eliminado.');
      setBorrar(null);
      traer(); cargar();
    } catch (e) {
      setBorrar((b) => ({ ...b, error: e.message, conRegistros: e.status === 409 }));
    } finally { setBorrando(false); }
  };

  const desactivar = async () => {
    setBorrando(true);
    try {
      const t = await adminService.tramite(borrar.id);
      await adminService.actualizarTramite(t.id, { ...t, activo: false });
      toast('Trámite desactivado: ya no aparece en la guía.');
      setBorrar(null);
      traer(); cargar();
    } catch (e) { setBorrar((b) => ({ ...b, error: e.message })); }
    finally { setBorrando(false); }
  };

  const cats = catalogo ? Object.entries(catalogo.CATS) : [];

  return (
    <>
      <Encabezado eyebrow="Catálogo" titulo="Trámites">
        <Link to="/admin/tramites/nuevo" className="inline-flex items-center rounded-full bg-navy px-4 py-2.5 text-sm font-bold text-fondo no-underline">+ Nuevo trámite</Link>
      </Encabezado>
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px_170px]">
        <Input type="search" placeholder="Buscar por código o nombre" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar trámite" />
        <Select value={f.categoria} onChange={(e) => filtrar({ categoria: e.target.value })} aria-label="Categoría">
          <option value="">Todas las categorías</option>
          {cats.map(([k, c]) => <option key={k} value={k}>{c.n}</option>)}
        </Select>
        <Select value={f.activo} onChange={(e) => filtrar({ activo: e.target.value })} aria-label="Estado">
          <option value="">Activos e inactivos</option><option value="1">Solo activos</option><option value="0">Solo inactivos</option>
        </Select>
      </div>
      {error && <Alerta>{error}</Alerta>}
      {datos && (
        <div className="tarjeta overflow-x-auto p-0">
          <table className="tabla min-w-[760px]">
            <thead><tr><th>Código</th><th>Trámite</th><th>Costo</th><th>Plazo</th><th>Inicia en</th><th>Estado</th><th className="text-right">Acciones</th></tr></thead>
            <tbody>
              {datos.datos.map((t) => (
                <tr key={t.id} className={t.activo ? '' : 'opacity-60'}>
                  <td className="mono whitespace-nowrap">{t.codigo}</td>
                  <td>
                    <b>{t.nombre}</b>
                    <div className="text-xs text-apagado">{t.categoriaNombre} · {t.requisitos.length} requisitos{t.soloMpa && ' · Solo MPA'}{t.registros > 0 && ` · ${t.registros} en seguimiento`}</div>
                  </td>
                  <td className="whitespace-nowrap">{money(t.costo)}</td>
                  <td className="whitespace-nowrap">{daysLabel(t.plazoDias)}</td>
                  <td>{t.inicio}</td>
                  <td>{t.activo ? <span className="pildora bg-caja-suave text-caja">Publicado</span> : <span className="pildora bg-hundido text-apagado">Desactivado</span>}</td>
                  <td className="whitespace-nowrap text-right">
                    <Link to={'/admin/tramites/' + t.id} className="mr-1 inline-block rounded-full px-3 py-1.5 text-sm font-bold text-navy no-underline hover:bg-hundido">Editar</Link>
                    <button className="cursor-pointer rounded-full bg-transparent px-3 py-1.5 text-sm font-bold text-red-700 hover:bg-hundido dark:text-red-400" onClick={() => setBorrar(t)}>Eliminar</button>
                  </td>
                </tr>
              ))}
              {!datos.datos.length && <tr><td colSpan={7} className="py-8 text-center text-apagado">No hay trámites con esos filtros.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {datos && <Paginacion pagina={datos.pagina} paginas={datos.paginas} total={datos.total} onPagina={(n) => filtrar({ pagina: n })} />}

      <Confirmar
        abierto={!!borrar} titulo={borrar?.conRegistros ? 'No se puede eliminar' : '¿Eliminar este trámite?'} peligro={!borrar?.conRegistros}
        textoConfirmar={borrar?.conRegistros ? 'Desactivar' : 'Eliminar'} cargando={borrando}
        onConfirmar={borrar?.conRegistros ? desactivar : eliminar} onCancelar={() => setBorrar(null)}
      >
        {borrar && (borrar.error
          ? <>{borrar.error}</>
          : <>Se eliminará <b>{borrar.codigo} · {borrar.nombre}</b> y sus requisitos. Esta acción no se puede deshacer.{borrar.registros > 0 && ` Ojo: ${borrar.registros} estudiantes lo siguen, así que solo podrás desactivarlo.`}</>)}
      </Confirmar>
    </>
  );
}
