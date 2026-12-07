/* Vista: crear o editar un trámite (RF-22). El código no cambia después de crearlo. */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useGuia } from '../../controllers/GuiaContext';
import { useToast } from '../../controllers/ToastContext';
import { soles } from '../../models/formato';
import { adminService } from '../../services/servicios';
import { Alerta, Boton, Campo, Encabezado, Input, Select, erroresDe } from '../comunes/UI';

const VACIO = { codigo: '', nombre: '', categoria: '', tipoCosto: 'monto', costo: '', costoTexto: '', porcentajeUIT: '', plazoDias: '', inicio: 'Mesa de partes', resuelve: '', requisitos: ['FUT', 'Recibo'], activo: true, soloMpa: false };

export default function TramiteForm() {
  const { id } = useParams();
  const editando = !!id;
  const navigate = useNavigate();
  const toast = useToast();
  const { catalogo, cargar } = useGuia();
  const [f, setF] = useState(editando ? null : VACIO);
  const [extra, setExtra] = useState({});
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [nuevoReq, setNuevoReq] = useState('');

  useEffect(() => {
    if (!editando) return;
    adminService.tramite(id).then((t) => {
      const numero = typeof t.costo === 'number';
      setF({
        codigo: t.codigo, nombre: t.nombre, categoria: t.categoria, tipoCosto: numero ? 'monto' : 'texto',
        costo: numero ? String(t.costo) : '', costoTexto: numero ? '' : t.costo, porcentajeUIT: String(t.porcentajeUIT ?? ''),
        plazoDias: String(t.plazoDias), inicio: t.inicio, resuelve: t.resuelve, requisitos: t.requisitos, activo: t.activo, soloMpa: t.soloMpa,
      });
      setExtra({ registros: t.registros, mpa: t.mpa, actualizadoEn: t.actualizadoEn });
    }).catch((e) => setError(e.message));
  }, [editando, id]);

  // Valores ya usados en el catálogo, para sugerirlos al escribir
  const sugerencias = useMemo(() => {
    const P = catalogo ? catalogo.PROC : [];
    return { inicio: [...new Set(P.map((p) => p.start))].sort(), resuelve: [...new Set(P.map((p) => p.auth))].sort() };
  }, [catalogo]);

  if (error && !f) return <Alerta>{error}</Alerta>;
  if (!f) return <p className="text-apagado">Cargando…</p>;

  const set = (k) => (e) => {
    setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
    setErrores((er) => (er[k] || (k === 'costoTexto' && er.costo) ? { ...er, [k === 'costoTexto' ? 'costo' : k]: undefined } : er));
  };
  const uit = catalogo ? Number(catalogo.UIT) : 0;
  const sugerido = f.porcentajeUIT !== '' && uit ? Math.round((Number(f.porcentajeUIT) / 100) * uit * 100) / 100 : null;

  const moverReq = (i, d) => setF((x) => {
    const r = x.requisitos.slice();
    const j = i + d;
    if (j < 0 || j >= r.length) return x;
    [r[i], r[j]] = [r[j], r[i]];
    return { ...x, requisitos: r };
  });
  const agregarReq = () => {
    const t = nuevoReq.trim();
    if (!t) return;
    setF((x) => ({ ...x, requisitos: [...x.requisitos, t] }));
    setNuevoReq('');
  };

  const validar = () => {
    const e = {};
    if (!editando && !/^[A-Za-z0-9.-]{1,20}$/.test(f.codigo.trim())) e.codigo = 'Usa solo letras, números, puntos o guiones (máx. 20).';
    if (f.nombre.trim().length < 3) e.nombre = 'Escribe el nombre del trámite.';
    if (!f.categoria) e.categoria = 'Elige una categoría.';
    if (f.tipoCosto === 'monto' && !(f.costo !== '' && Number(f.costo) >= 0)) e.costo = 'Escribe el monto (0 si es gratuito).';
    if (f.tipoCosto === 'texto' && f.costoTexto.trim().length < 2) e.costo = 'Escribe un texto, por ejemplo “Según MINEDU”.';
    if (f.porcentajeUIT !== '' && !(Number(f.porcentajeUIT) >= 0 && Number(f.porcentajeUIT) <= 1000)) e.porcentajeUIT = 'Entre 0 y 1000.';
    const pl = Number(f.plazoDias);
    if (!Number.isInteger(pl) || pl < 1 || pl > 365) e.plazoDias = 'Entre 1 y 365 días hábiles.';
    if (f.inicio.trim().length < 2) e.inicio = 'Indica dónde empieza el trámite.';
    if (f.resuelve.trim().length < 2) e.resuelve = 'Indica quién lo resuelve.';
    return e;
  };

  const guardar = async (ev) => {
    ev.preventDefault();
    const e = validar();
    setErrores(e);
    setError('');
    if (Object.keys(e).length) { setTimeout(() => document.querySelector('[aria-invalid="true"]')?.focus(), 0); return; }
    const cuerpo = {
      nombre: f.nombre.trim(), categoria: f.categoria, requisitos: f.requisitos.map((r) => r.trim()).filter(Boolean),
      porcentajeUIT: f.porcentajeUIT === '' ? 0 : Number(f.porcentajeUIT),
      costo: f.tipoCosto === 'monto' ? Number(f.costo) : f.costoTexto.trim(),
      plazoDias: Number(f.plazoDias), inicio: f.inicio.trim(), resuelve: f.resuelve.trim(), activo: f.activo, soloMpa: f.soloMpa,
    };
    if (!editando) cuerpo.codigo = f.codigo.trim();
    setGuardando(true);
    try {
      if (editando) await adminService.actualizarTramite(id, cuerpo);
      else await adminService.crearTramite(cuerpo);
      toast(editando ? 'Trámite actualizado.' : 'Trámite creado y publicado en la guía.');
      cargar();
      navigate('/admin/tramites');
    } catch (err) {
      setErrores(erroresDe(err));
      setError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally { setGuardando(false); }
  };

  return (
    <form onSubmit={guardar} noValidate>
      <Encabezado eyebrow={editando ? `Trámite ${f.codigo}` : 'Catálogo'} titulo={editando ? 'Editar trámite' : 'Nuevo trámite'}>
        <Link to="/admin/tramites" className="inline-flex items-center rounded-full bg-hundido px-4 py-2.5 text-sm font-bold text-tinta no-underline">Cancelar</Link>
        <Boton type="submit" cargando={guardando}>{editando ? 'Guardar cambios' : 'Crear trámite'}</Boton>
      </Encabezado>
      {error && <div className="mb-4"><Alerta>{error}</Alerta></div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="tarjeta space-y-4">
            <h2 className="text-xl">Datos del TUPA</h2>
            <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
              <Campo label="Código TUPA" error={errores.codigo} ayuda={editando ? 'No se puede cambiar.' : 'Ej.: 5.4'}>
                <Input name="codigo" value={f.codigo} onChange={set('codigo')} disabled={editando} maxLength={20} error={errores.codigo} />
              </Campo>
              <Campo label="Nombre" error={errores.nombre}><Input name="nombre" value={f.nombre} onChange={set('nombre')} maxLength={255} error={errores.nombre} /></Campo>
            </div>
            <Campo label="Categoría" error={errores.categoria}>
              <Select name="categoria" value={f.categoria} onChange={set('categoria')} error={errores.categoria}>
                <option value="">Elige…</option>
                {catalogo && Object.entries(catalogo.CATS).map(([k, c]) => <option key={k} value={k}>{c.n}</option>)}
              </Select>
            </Campo>
            <fieldset className="space-y-3">
              <legend className="etiqueta">Costo</legend>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2"><input type="radio" name="tipoCosto" value="monto" checked={f.tipoCosto === 'monto'} onChange={set('tipoCosto')} /> Monto en soles</label>
                <label className="flex items-center gap-2"><input type="radio" name="tipoCosto" value="texto" checked={f.tipoCosto === 'texto'} onChange={set('tipoCosto')} /> Sin monto fijo (texto)</label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {f.tipoCosto === 'monto'
                  ? <Campo label="Monto (S/)" error={errores.costo} ayuda="0 = gratuito"><Input name="costo" type="number" min="0" step="0.01" value={f.costo} onChange={set('costo')} error={errores.costo} /></Campo>
                  : <Campo label="Texto del costo" error={errores.costo}><Input name="costoTexto" value={f.costoTexto} onChange={set('costoTexto')} placeholder="Según MINEDU" maxLength={120} error={errores.costo} /></Campo>}
                <Campo label="% de la UIT" error={errores.porcentajeUIT} ayuda={sugerido !== null && f.tipoCosto === 'monto' ? `Equivale a ${soles(sugerido)} con la UIT de ${soles(uit)}.` : 'Opcional'}>
                  <div className="flex gap-2">
                    <Input name="porcentajeUIT" type="number" min="0" step="0.001" value={f.porcentajeUIT} onChange={set('porcentajeUIT')} error={errores.porcentajeUIT} />
                    {sugerido !== null && f.tipoCosto === 'monto' && <Boton type="button" variante="secundario" onClick={() => { setF((x) => ({ ...x, costo: String(sugerido) })); setErrores((er) => ({ ...er, costo: undefined })); }} title="Usar el monto calculado">Usar</Boton>}
                  </div>
                </Campo>
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-3">
              <Campo label="Plazo (días hábiles)" error={errores.plazoDias}><Input name="plazoDias" type="number" min="1" max="365" value={f.plazoDias} onChange={set('plazoDias')} error={errores.plazoDias} /></Campo>
              <Campo label="Dónde empieza" error={errores.inicio}>
                <Input name="inicio" list="lista-inicio" value={f.inicio} onChange={set('inicio')} maxLength={80} error={errores.inicio} />
                <datalist id="lista-inicio">{sugerencias.inicio.map((x) => <option key={x} value={x} />)}</datalist>
              </Campo>
              <Campo label="Quién resuelve" error={errores.resuelve}>
                <Input name="resuelve" list="lista-resuelve" value={f.resuelve} onChange={set('resuelve')} maxLength={160} error={errores.resuelve} />
                <datalist id="lista-resuelve">{sugerencias.resuelve.map((x) => <option key={x} value={x} />)}</datalist>
              </Campo>
            </div>
          </section>

          <section className="tarjeta">
            <h2 className="mb-1 text-xl">Requisitos</h2>
            <p className="mb-4 text-sm text-apagado">En el orden en que se muestran. Si un requisito se llama “FUT”, la ficha muestra el botón para llenarlo en línea.{extra.mpa?.length ? ' Este trámite tiene un proceso del MPA vinculado: la guía muestra los requisitos del MPA, que son más detallados.' : ''}</p>
            {errores.requisitos && <p className="error-campo mb-2">{errores.requisitos}</p>}
            <ol className="mb-3 space-y-2">
              {f.requisitos.map((r, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="mono w-6 text-right text-apagado">{i + 1}.</span>
                  <Input value={r} aria-label={'Requisito ' + (i + 1)} onChange={(e) => setF((x) => ({ ...x, requisitos: x.requisitos.map((y, k) => (k === i ? e.target.value : y)) }))} maxLength={500} />
                  <Boton type="button" variante="fantasma" className="px-2" onClick={() => moverReq(i, -1)} disabled={i === 0} aria-label="Subir">↑</Boton>
                  <Boton type="button" variante="fantasma" className="px-2" onClick={() => moverReq(i, 1)} disabled={i === f.requisitos.length - 1} aria-label="Bajar">↓</Boton>
                  <Boton type="button" variante="fantasma" className="px-2 text-red-700 dark:text-red-400" onClick={() => setF((x) => ({ ...x, requisitos: x.requisitos.filter((_, k) => k !== i) }))} aria-label={'Quitar requisito ' + (i + 1)}>✕</Boton>
                </li>
              ))}
            </ol>
            <div className="flex gap-2">
              <Input value={nuevoReq} placeholder="Nuevo requisito, p. ej. Copia de DNI" onChange={(e) => setNuevoReq(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregarReq(); } }} maxLength={500} aria-label="Nuevo requisito" />
              <Boton type="button" variante="secundario" onClick={agregarReq}>Agregar</Boton>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="tarjeta space-y-3">
            <h2 className="text-xl">Publicación</h2>
            <label className="flex items-start gap-3"><input type="checkbox" name="activo" checked={f.activo} onChange={set('activo')} className="mt-1" /><span><b>Publicado en la guía</b><br /><span className="text-sm text-apagado">Si lo desactivas deja de verse, pero los estudiantes que lo siguen conservan su registro.</span></span></label>
            <label className="flex items-start gap-3"><input type="checkbox" name="soloMpa" checked={f.soloMpa} onChange={set('soloMpa')} className="mt-1" /><span><b>Solo en el MPA</b><br /><span className="text-sm text-apagado">Proceso descrito en el Manual de Procesos que no figura en el TUPA.</span></span></label>
          </section>
          {editando && (
            <section className="tarjeta space-y-2 text-sm">
              <h2 className="text-xl">Información</h2>
              <p><b>{extra.registros || 0}</b> estudiantes lo tienen en Mis trámites.</p>
              {extra.mpa?.length > 0 && <p>Proceso del MPA: {extra.mpa.map((m) => `${m.nombre} (pág. ${m.pagina})`).join(', ')}.</p>}
              {extra.actualizadoEn && <p className="text-apagado">Última modificación: {extra.actualizadoEn}</p>}
            </section>
          )}
        </aside>
      </div>
    </form>
  );
}
