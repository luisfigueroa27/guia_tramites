/* Modelo: rutas frecuentes (portado de app.js v1). */

export const TIPOS = { pasos: 'Pasos en orden', opciones: 'Elige una opción', mixto: 'Pasos y opciones' };
export const MODOS = { elegir: 'Elige una opción', si: 'Solo si te aplica' };
export const ROUTES_VISIBLE = 8;

export function buildRoute(r) {
  const e = r.etapas.map((x) => ({
    t: x.titulo,
    m: x.modo,
    n: x.nota || '',
    o: x.tramites.map((y) => (typeof y === 'string' ? { c: y, w: '' } : { c: y.codigo, w: y.cuando || '' })),
  }));
  return {
    id: r.id, pr: r.prioridad || 99, t: r.titulo, d: r.descripcion, k: r.tipo, p: r.perfiles || [], a: r.aviso || '', e,
    c: [...new Set(e.flatMap((x) => x.o.map((y) => y.c)))],
    fijos: e.filter((x) => x.m === 'paso').flatMap((x) => x.o.map((y) => y.c)),
  };
}

/** Costo estimado: en rutas de opciones, del trámite más barato al más caro; en rutas con pasos, suma los pasos fijos
    y la opción más barata/cara de cada elección; lo opcional solo suma al máximo. */
export function routeCost(r, byCode) {
  let lo = 0, hi = 0, open = false;
  const all = [];
  r.e.forEach((e) => {
    const costs = e.o.map((x) => byCode[x.c].cost), nums = costs.filter((v) => typeof v === 'number');
    if (nums.length < costs.length) open = true;
    if (!nums.length) return;
    all.push(...nums);
    const mn = Math.min(...nums), mx = Math.max(...nums);
    if (e.m === 'paso') { lo += mn; hi += mx; }
    else if (e.m === 'elegir') { lo += mn; hi += mx; }
    else hi += mx;
  });
  if (r.k === 'opciones' && all.length) { lo = Math.min(...all); hi = Math.max(...all); }
  const f = (v) => 'S/ ' + v.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const txt = hi === 0 ? 'Gratuito' : lo === hi ? f(lo) : `${f(lo)} – ${f(hi)}`;
  return open ? txt + ' + según contrata' : txt;
}

/** Cadena de códigos que se muestra en la tarjeta: [[códigos, extra], …] y el separador entre grupos. */
export function routeChain(r) {
  const cap = (cs, n) => ({ codes: cs.slice(0, n), more: cs.length > n ? cs.length - n : 0 });
  if (r.k === 'opciones') return { groups: [cap(r.c, 4)], inner: '·', between: null };
  return { groups: r.e.map((e) => cap(e.o.map((x) => x.c), 2)), inner: '/', between: '→' };
}

export const rutasDelPerfil = (ROUTES, profile) =>
  ROUTES.map((r, i) => [r, i]).filter(([r]) => profile === 'todos' || r.p.includes(profile));
