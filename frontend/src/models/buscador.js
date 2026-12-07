/* Modelo: buscador por intención (portado de app.js v1 sin cambios de puntaje). */
import { norm } from './formato';

export function words(q, STOP) {
  return norm(q).split(/[^a-z0-9ñ.]+/).filter((w) => w.length > 1 && !STOP.includes(w));
}

export function detectIntent(ws, INTENTS) {
  let best = null, hits = 0;
  INTENTS.forEach((it) => {
    const h = ws.filter((w) => it.k.some((k) => w.startsWith(k))).length;
    if (h > hits) { hits = h; best = it; }
  });
  return best;
}

/** Devuelve null si no hay palabras útiles; si no, {ws, intent, scored: [{p, s}] ordenado por puntaje}. */
export function search(q, { PROC, STOP, SYN, INTENTS }) {
  const ws = words(q, STOP);
  if (!ws.length) return null;
  const synKeys = Object.keys(SYN).map((k) => [norm(k), SYN[k].map(norm)]);
  const scored = PROC.map((p) => {
    let s = 0;
    ws.forEach((w) => {
      if (p.code === w) s += 20;
      if (p._name.includes(w)) s += 6;
      else if (p._all.includes(w)) s += 2;
      synKeys.forEach(([k, ts]) => {
        if (w.startsWith(k)) ts.forEach((t) => { if (p._name.includes(t)) s += 4; else if (p._all.includes(t)) s += 1; });
      });
    });
    return { p, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  return { ws, intent: detectIntent(ws, INTENTS), scored };
}

/** Parte un texto en trozos [texto, resaltado] según las palabras buscadas (equivale a mark() de v1). */
export function markSegments(text, ws) {
  if (!ws || !ws.length) return [[text, false]];
  const chars = [...text];
  const n = chars.map((ch) => norm(ch));
  const flat = n.join('');
  const on = new Array(chars.length).fill(false);
  const pos = [];
  let acc = 0;
  n.forEach((s) => { pos.push(acc); acc += s.length; });
  ws.filter((w) => w.length > 2).forEach((w) => {
    let i = flat.indexOf(w);
    while (i >= 0) {
      chars.forEach((_, ci) => { if (pos[ci] >= i && pos[ci] < i + w.length) on[ci] = true; });
      i = flat.indexOf(w, i + 1);
    }
  });
  const out = [];
  chars.forEach((c, i) => {
    const last = out[out.length - 1];
    if (last && last[1] === on[i]) last[0] += c;
    else out.push([c, on[i]]);
  });
  return out;
}

/**
 * Arma lo que muestra el catálogo con los filtros actuales (renderCatalog de v1, sin el HTML).
 */
export function resultadosCatalogo(cat, { q, profile, catSel }) {
  const { PROC, CATS, byCode } = cat;
  const res = search(q, cat);
  const inProfile = (p) => profile === 'todos' || CATS[p.cat].p.includes(profile);
  let base = res ? res.scored.map((x) => x.p) : PROC.slice();
  base = base.filter(inProfile);
  const counts = {};
  base.forEach((p) => { counts[p.cat] = (counts[p.cat] || 0) + 1; });
  const catActual = catSel !== 'all' && !counts[catSel] ? 'all' : catSel;
  const inCat = (p) => catActual === 'all' || p.cat === catActual;
  const shown = base.filter(inCat);
  let best = [], rest = shown;
  if (res && shown.length) {
    if (res.intent) {
      best = res.intent.c.map((c) => byCode[c]).filter((p) => p && inProfile(p) && inCat(p));
      rest = shown.filter((p) => !res.intent.c.includes(p.code));
    } else {
      const top = res.scored[0].s;
      const strong = new Set(res.scored.filter((x) => x.s >= top * 0.75).map((x) => x.p.code));
      best = shown.filter((p) => strong.has(p.code)).slice(0, 5);
      rest = shown.filter((p) => !best.includes(p));
    }
  }
  return { res, ws: res ? res.ws : [], base, counts, catActual, shown, best, rest };
}
