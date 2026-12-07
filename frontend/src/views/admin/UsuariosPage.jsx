/* Vista: listado de cuentas (RF-25). */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fechaHora } from '../../models/formato';
import { adminService } from '../../services/servicios';
import { Alerta, Encabezado, Input, Paginacion, Select } from '../comunes/UI';

export default function UsuariosPage() {
  const [params, setParams] = useSearchParams();
  const f = { q: params.get('q') || '', rol: params.get('rol') || '', activo: params.get('activo') ?? '', pagina: Number(params.get('pagina') || 1) };
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState(f.q);

  const filtrar = (c) => {
    const n = { ...f, pagina: 1, ...c };
    const p = new URLSearchParams();
    Object.entries(n).forEach(([k, v]) => { if (v !== '' && !(k === 'pagina' && v === 1)) p.set(k, v); });
    setParams(p, { replace: true });
  };
  useEffect(() => { adminService.usuarios({ ...f, porPagina: 20 }).then(setDatos).catch((e) => setError(e.message)); }, [params.toString()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => { if (q !== f.q) filtrar({ q }); }, 300); return () => clearTimeout(t); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Encabezado eyebrow="Cuentas" titulo="Usuarios">
        <Link to="/admin/usuarios/nuevo" className="inline-flex items-center rounded-full bg-navy px-4 py-2.5 text-sm font-bold text-fondo no-underline">+ Nuevo usuario</Link>
      </Encabezado>
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_170px]">
        <Input type="search" placeholder="Buscar por DNI o nombre" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar usuario" />
        <Select value={f.rol} onChange={(e) => filtrar({ rol: e.target.value })} aria-label="Rol">
          <option value="">Todos los roles</option><option value="estudiante">Estudiantes</option><option value="administrador">Administradores</option>
        </Select>
        <Select value={f.activo} onChange={(e) => filtrar({ activo: e.target.value })} aria-label="Estado">
          <option value="">Activos e inactivos</option><option value="1">Solo activos</option><option value="0">Solo inactivos</option>
        </Select>
      </div>
      {error && <Alerta>{error}</Alerta>}
      {datos && (
        <div className="tarjeta overflow-x-auto p-0">
          <table className="tabla min-w-[700px]">
            <thead><tr><th>DNI</th><th>Nombre</th><th>Rol</th><th>Estado</th><th>Último ingreso</th><th className="text-right">Acciones</th></tr></thead>
            <tbody>
              {datos.datos.map((u) => (
                <tr key={u.id} className={u.activo ? '' : 'opacity-60'}>
                  <td className="mono">{u.dni}</td>
                  <td><b>{u.apellidos}, {u.nombres}</b><div className="text-xs text-apagado">{[u.programa, u.semestre && 'Sem. ' + u.semestre].filter(Boolean).join(' · ')}</div></td>
                  <td>{u.rol === 'administrador' ? <span className="pildora bg-navy-suave text-navy">Administrador</span> : <span className="pildora bg-hundido text-apagado">Estudiante</span>}</td>
                  <td>
                    {u.activo ? <span className="pildora bg-caja-suave text-caja">Activo</span> : <span className="pildora bg-hundido text-apagado">Desactivado</span>}
                    {u.debeCambiarPassword && <div className="mt-1 text-xs text-azafran-tinta">Contraseña temporal</div>}
                  </td>
                  <td className="whitespace-nowrap text-apagado">{u.ultimoAcceso ? fechaHora(u.ultimoAcceso) : 'Nunca'}</td>
                  <td className="text-right"><Link to={'/admin/usuarios/' + u.id} className="inline-block rounded-full px-3 py-1.5 text-sm font-bold text-navy no-underline hover:bg-hundido">Editar</Link></td>
                </tr>
              ))}
              {!datos.datos.length && <tr><td colSpan={6} className="py-8 text-center text-apagado">No hay usuarios con esos filtros.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {datos && <Paginacion pagina={datos.pagina} paginas={datos.paginas} total={datos.total} onPagina={(n) => filtrar({ pagina: n })} />}
    </>
  );
}
