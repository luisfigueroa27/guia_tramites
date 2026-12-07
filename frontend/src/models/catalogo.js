/* Modelo: arma el catálogo a partir de la respuesta de GET /api/guia.
   Es la función init() de app.js v1, que antes leía los JSON de /data. */
import { makeSlug, norm } from './formato';
import { buildRoute } from './rutas';

export function construirCatalogo(api) {
  const CATS = Object.fromEntries(Object.entries(api.categorias).map(([k, v]) => [k, { n: v.nombre, p: v.perfiles }]));
  const PROFILES = api.perfiles.map((p) => ({ id: p.id, n: p.nombre, d: p.descripcion }));
  const ROUTES = api.rutas.map(buildRoute).sort((a, b) => a.pr - b.pr); // menor "prioridad" primero; sort es estable
  const GLOSS = api.glosario.map((g) => [g.termino, g.definicion]);
  const STOP = api.buscador.palabrasIgnoradas || [];
  const SYN = api.buscador.sinonimos || {};
  const INTENTS = (api.buscador.intenciones || []).map((i) => ({ k: i.claves, t: i.titulo, a: i.respuesta, c: i.tramites }));
  const MPA = api.mpa && api.mpa.procesos ? api.mpa : null;

  let PROC = api.tramites.map((x) => ({
    id: x.id,
    code: x.codigo,
    name: x.nombre,
    reqs: x.requisitos,
    pct: x.porcentajeUIT,
    cost: x.costo,
    days: x.plazoDias,
    start: x.inicio,
    auth: x.resuelve,
    cat: x.categoria,
    onlyMPA: !!x.soloMpa,
  }));
  PROC = PROC.filter((p) => CATS[p.cat]);
  const byCode = Object.fromEntries(PROC.map((p) => [p.code, p]));
  if (MPA) MPA.procesos.forEach((m) => (m.tupa || []).forEach((c) => { if (byCode[c]) byCode[c].mpa = m; }));
  const bySlug = {};
  PROC.forEach((p) => {
    let sl = makeSlug(p.name);
    if (bySlug[sl]) sl += '-' + p.code.replace(/\./g, '-');
    p.slug = sl;
    bySlug[sl] = p;
  });
  PROC.forEach((p) => {
    p._name = norm(p.name);
    p._all = norm(p.name + ' ' + p.reqs.join(' ') + ' ' + CATS[p.cat].n + ' ' + p.start + ' ' + p.auth +
      (p.mpa ? ' ' + p.mpa.nombre + ' ' + p.mpa.descripcion + ' ' + p.mpa.requisitos.join(' ') : ''));
  });
  // Rutas que apuntan a trámites desactivados o eliminados: se quitan esas opciones para no romper la guía
  const rutas = ROUTES.map((r) => {
    const e = r.e.map((x) => ({ ...x, o: x.o.filter((y) => byCode[y.c]) })).filter((x) => x.o.length);
    const c = r.c.filter((x) => byCode[x]);
    return { ...r, e, c, fijos: r.fijos.filter((x) => byCode[x]) };
  }).filter((r) => r.c.length);

  return {
    UIT: api.uit, CATS, PROFILES, ROUTES: rutas, GLOSS, SYN, STOP, INTENTS,
    PROGRAMAS: api.programas, SEMESTRES: api.semestres, PROC, byCode, bySlug, MPA,
  };
}
