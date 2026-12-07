/* Modelo: reglas de una ficha de trámite (portado de app.js v1). */
import { daysLabel, money, norm } from './formato';

/** El MPA detalla mejor los requisitos: si hay proceso vinculado, se usan los suyos. */
export const reqsOf = (p) => (p.mpa ? p.mpa.requisitos : p.reqs);

export const needsFUT = (p) => reqsOf(p).some((r) => /\bfut\b/i.test(r));

export const docsFor = (p) => reqsOf(p).filter((r) => !/\bfut\b|^recibo|comprobante/i.test(r.trim()));

/** Busca la sigla como palabra completa (para que "UD" no coincida con "estudios"). */
export function glossFor(req, GLOSS) {
  const r = ' ' + norm(req).replace(/[^a-z0-9ñ]+/g, ' ') + ' ';
  const g = GLOSS.find(([t]) => t.split(' / ').some((x) => r.includes(' ' + norm(x).replace(/[^a-z0-9ñ]+/g, ' ').trim() + ' ')));
  return g ? g[1] : '';
}

export function stepsFor(p) {
  const s = [];
  const hasFUT = needsFUT(p);
  const paid = typeof p.cost === 'number' && p.cost > 0;
  const docs = reqsOf(p).filter((r) => !/^recibo|comprobante|\bfut\b/i.test(r));
  s.push(['Reúne tus requisitos', docs.length
    ? 'Usa la lista de arriba para marcar lo que ya tienes (' + docs.length + (docs.length === 1 ? ' documento' : ' documentos') + ').'
    : 'Solo necesitas el comprobante de pago.']);
  if (paid) s.push(['Paga en Caja', `Abona ${money(p.cost)} y guarda el recibo; es parte de tu expediente.`]);
  else if (p.cost === 0) s.push(['No pagas nada', 'Este trámite es gratuito, pero igual debes presentar los documentos.']);
  else s.push(['Consulta el monto', `El costo es: ${p.cost}. Pregunta en Caja antes de presentar.`]);
  if (hasFUT) s.push(['Llena el FUT', 'Indica tu nombre, programa, semestre y qué solicitas. Fírmalo.']);
  if (p.start === 'Caja') s.push(['Entrega en Caja', 'Presenta tus documentos junto con el pago. Allí mismo inicia tu trámite.']);
  else s.push([`Presenta en ${p.start}`, 'Entrega todo junto y pide tu cargo con fecha y número de expediente. Te servirá para hacer seguimiento.']);
  s.push(['Espera la respuesta', `Plazo máximo: ${daysLabel(p.days)}. Lo resuelve ${p.auth}.`]);
  return s;
}

export const inRoutes = (p, ROUTES) => ROUTES.map((r, i) => [r, i]).filter(([r]) => r.c.includes(p.code));

export function related(p, { ROUTES, PROC, byCode }) {
  const r = ROUTES.filter((rt) => rt.c.includes(p.code)).flatMap((rt) => rt.c).filter((c) => c !== p.code);
  const pool = r.length ? [...new Set(r)] : PROC.filter((x) => x.cat === p.cat && x.code !== p.code).map((x) => x.code);
  return pool.slice(0, 4).map((c) => byCode[c]).filter(Boolean);
}

export const summary = (p) =>
  `${p.name} (TUPA ${p.code})\nCosto: ${money(p.cost)}\nPlazo: ${daysLabel(p.days)}\nEmpieza en: ${p.start}\nResuelve: ${p.auth}\nLlevar: ${reqsOf(p).join(', ')}`;

export const totalCosto = (items) => items.reduce((a, p) => a + (typeof p.cost === 'number' ? p.cost : 0), 0);

/** Paginación: devuelve los elementos de la página y los datos de la barra de páginas. */
export function paginate(arr, page, size) {
  const pages = Math.max(1, Math.ceil(arr.length / size));
  const cur = Math.min(page, pages);
  const from = (cur - 1) * size;
  const slice = arr.slice(from, from + size);
  const nums = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - cur) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  return { slice, pages, cur, nums, from, total: arr.length };
}
