/* Modelo: estados de un registro de "Mis trámites", alineados al recorrido del MPA (research.md, D8). */

export const ESTADOS = [
  { id: 'por_iniciar', nombre: 'Por iniciar', ayuda: 'Lo agregaste a tu lista.', color: 'muted' },
  { id: 'requisitos_listos', nombre: 'Requisitos listos', ayuda: 'Ya tienes todos los documentos.', color: 'navy' },
  { id: 'pagado', nombre: 'Pagado', ayuda: 'Pagaste en Caja. Guarda tu recibo.', color: 'caja' },
  { id: 'presentado', nombre: 'Presentado', ayuda: 'Lo entregaste en Mesa de partes. Anota tu número de expediente.', color: 'mesa' },
  { id: 'en_evaluacion', nombre: 'En evaluación', ayuda: 'La oficina lo está revisando.', color: 'mesa' },
  { id: 'observado', nombre: 'Observado', ayuda: 'Falta o hay que corregir algo. Revisa la observación.', color: 'saffron' },
  { id: 'finalizado', nombre: 'Finalizado', ayuda: 'Recibiste la respuesta o el documento.', color: 'caja' },
  { id: 'cancelado', nombre: 'Cancelado', ayuda: 'Ya no harás este trámite.', color: 'muted' },
];

export const ESTADO = Object.fromEntries(ESTADOS.map((e) => [e.id, e]));
export const nombreEstado = (id) => ESTADO[id]?.nombre ?? id;

/** Avance del recorrido (0–100) para la barra de "Mis trámites". */
const ORDEN = ['por_iniciar', 'requisitos_listos', 'pagado', 'presentado', 'en_evaluacion', 'finalizado'];
export function avanceEstado(id) {
  if (id === 'observado') return 70;
  if (id === 'cancelado') return 0;
  const i = ORDEN.indexOf(id);
  return i < 0 ? 0 : Math.round((i / (ORDEN.length - 1)) * 100);
}

/** Siguiente paso sugerido según el estado actual. */
export function siguientePaso(reg) {
  switch (reg.estado) {
    case 'por_iniciar': return 'Marca los requisitos que ya tienes.';
    case 'requisitos_listos': return typeof reg.tramite.costo === 'number' && reg.tramite.costo > 0 ? 'Paga en Caja y anota el número de recibo.' : `Preséntalo en ${reg.tramite.inicio}.`;
    case 'pagado': return `Preséntalo en ${reg.tramite.inicio} y anota tu número de expediente.`;
    case 'presentado':
    case 'en_evaluacion': return reg.fechaEstimada ? 'Espera la respuesta hasta la fecha estimada.' : 'Espera la respuesta.';
    case 'observado': return 'Corrige lo observado y vuelve a presentarlo.';
    default: return '';
  }
}
