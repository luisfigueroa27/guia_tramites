/* Modelo: formato de textos, montos y fechas (portado de app.js v1 sin cambios de lógica). */

/** Minúsculas sin tildes, para comparar textos. */
export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Dirección legible para cada ficha: #constancia-de-estudios en vez de #t5.4 */
export function makeSlug(name) {
  let s = norm(name).replace(/[^a-z0-9ñ]+/g, '-').replace(/^-+|-+$/g, '');
  if (s.length > 90) s = s.slice(0, 90).replace(/-[^-]*$/, '');
  return s;
}

export const soles = (v) => 'S/ ' + v.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Monto en soles, "Gratuito" si es 0, o el texto tal cual ("Según MINEDU"). */
export const money = (v) => (typeof v === 'number' ? (v === 0 ? 'Gratuito' : soles(v)) : v);

export const chipClass = (s) => (s === 'Caja' ? 'c-caja' : s === 'Mesa de partes' ? 'c-mesa' : 'c-ofi');

export const daysLabel = (d) => (d === 1 ? '1 día hábil' : d + ' días hábiles');

/** Suma días hábiles (lunes a viernes) a una fecha. No descuenta feriados. */
export function sumarDiasHabiles(n, desde = new Date()) {
  const d = new Date(desde);
  let k = 0;
  while (k < n) {
    d.setDate(d.getDate() + 1);
    const w = d.getDay();
    if (w !== 0 && w !== 6) k++;
  }
  return d;
}

export const addBusinessDays = (n, desde) =>
  sumarDiasHabiles(n, desde).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });

export const todayLong = () => new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });

/** Fecha AAAA-MM-DD → "lunes, 5 de enero de 2026" (sin desfase de zona horaria). */
export function fechaLarga(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/** "2026-12-03 10:15:00" → "3 dic. 2026, 10:15" */
export function fechaHora(s) {
  if (!s) return '—';
  const d = new Date(s.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString('es-PE', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
