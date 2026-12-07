/* Vista: auditoría de acciones (RF-28). */
import { useEffect, useState } from 'react';
import { fechaHora } from '../../models/formato';
import { adminService } from '../../services/servicios';
import { Alerta, Encabezado, Paginacion, Select } from '../comunes/UI';

const ACCIONES = { crear: 'Creó', editar: 'Editó', eliminar: 'Eliminó', login: 'Ingresó', login_fallido: 'Intento fallido', cambiar_password: 'Cambió su contraseña', restablecer_password: 'Restableció la contraseña' };
const ENTIDADES = { tramite: 'trámite', usuario: 'usuario', registro: 'registro', configuracion: 'configuración' };

function resumen(a) {
  const d = a.detalle || {};
  if (a.entidad === 'tramite') return `${d.codigo || d.despues?.codigo || ''} ${d.nombre || d.despues?.nombre || ''}`.trim();
  if (a.entidad === 'usuario') return d.dni ? `DNI ${d.dni}${d.rol ? ' · ' + d.rol : ''}` : '';
  if (a.entidad === 'registro') return `DNI ${d.dni} · ${d.tramite} · ${(d.estado || []).join(' → ')}`;
  if (a.entidad === 'configuracion') return `${a.entidadId}: ${d.antes} → ${d.despues}`;
  return '';
}

export default function AuditoriaPage() {
  const [pagina, setPagina] = useState(1);
  const [entidad, setEntidad] = useState('');
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { adminService.auditoria({ pagina, entidad, porPagina: 30 }).then(setDatos).catch((e) => setError(e.message)); }, [pagina, entidad]);
  return (
    <>
      <Encabezado eyebrow="Rastro" titulo="Auditoría">
        <Select value={entidad} onChange={(e) => { setEntidad(e.target.value); setPagina(1); }} aria-label="Filtrar por tipo">
          <option value="">Todo</option>{Object.entries(ENTIDADES).map(([k, v]) => <option key={k} value={k}>{v[0].toUpperCase() + v.slice(1)}</option>)}
        </Select>
      </Encabezado>
      {error && <Alerta>{error}</Alerta>}
      {datos && (
        <div className="tarjeta overflow-x-auto p-0">
          <table className="tabla min-w-[700px]">
            <thead><tr><th>Fecha</th><th>Quién</th><th>Acción</th><th>Detalle</th><th>IP</th></tr></thead>
            <tbody>
              {datos.datos.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap text-apagado">{fechaHora(a.creadoEn)}</td>
                  <td>{a.usuario ? <><b>{a.usuario.nombre}</b><div className="mono text-xs text-apagado">{a.usuario.dni}</div></> : <span className="text-apagado">—</span>}</td>
                  <td className="whitespace-nowrap">{ACCIONES[a.accion] || a.accion} {['crear', 'editar', 'eliminar'].includes(a.accion) && ENTIDADES[a.entidad]}</td>
                  <td>{resumen(a)}</td>
                  <td className="mono text-xs text-apagado">{a.ip}</td>
                </tr>
              ))}
              {!datos.datos.length && <tr><td colSpan={5} className="py-8 text-center text-apagado">Sin registros.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {datos && <Paginacion pagina={datos.pagina} paginas={datos.paginas} total={datos.total} onPagina={setPagina} />}
    </>
  );
}
