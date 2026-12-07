/* Modelo: Formulario Único de Trámite (portado de app.js v1). */
import { todayLong } from './formato';

export const FUT_KEY = 'mahp-fut-datos';
export const PERSONAL = ['fut-nombre', 'fut-dni', 'fut-condicion', 'fut-programa', 'fut-semestre', 'fut-codigo', 'fut-domicilio', 'fut-distrito', 'fut-celular', 'fut-correo'];
export const CONDICIONES = ['Estudiante', 'Egresado', 'Postulante', 'Otro'];

export function futLoad() {
  try { return JSON.parse(localStorage.getItem(FUT_KEY) || 'null'); } catch { return null; }
}
export function futSaveLocal(d) {
  try { localStorage.setItem(FUT_KEY, JSON.stringify(d)); } catch { /* sin almacenamiento */ }
}
export function futForget() {
  try { localStorage.removeItem(FUT_KEY); } catch { /* sin almacenamiento */ }
}

export const motivoDefault = (p) => `Me dirijo a usted para solicitar «${p.name}» (TUPA ${p.code}), por el siguiente motivo: `;

/** Datos del perfil del usuario con sesión → campos del FUT (RF-19). */
export function futDesdeUsuario(u) {
  if (!u) return null;
  return {
    'fut-nombre': `${u.apellidos} ${u.nombres}`.trim(),
    'fut-dni': u.dni,
    'fut-condicion': u.condicion || 'Estudiante',
    'fut-programa': u.programa || '',
    'fut-semestre': u.semestre || '',
    'fut-codigo': u.codigoEstudiante || '',
    'fut-domicilio': u.domicilio || '',
    'fut-distrito': u.distrito || '',
    'fut-celular': u.celular || '',
    'fut-correo': u.email || '',
  };
}

/** Campos del FUT → cuerpo de PUT /api/perfil. */
export const perfilDesdeFut = (d) => ({
  condicion: d['fut-condicion'], programa: d['fut-programa'], semestre: d['fut-semestre'], codigoEstudiante: d['fut-codigo'],
  domicilio: d['fut-domicilio'], distrito: d['fut-distrito'], celular: d['fut-celular'], email: d['fut-correo'],
});

/** Devuelve {errs: [mensajes], bad: {campo: true}}. */
export function futValidate(d) {
  const errs = [], bad = {};
  const mark = (id, isBad, msg) => { bad[id] = !!isBad; if (isBad) errs.push(msg); };
  mark('fut-nombre', d['fut-nombre'].length < 5, 'Escribe tus apellidos y nombres completos.');
  mark('fut-dni', !/^\d{8}$/.test(d['fut-dni']), 'El DNI debe tener 8 dígitos.');
  mark('fut-celular', !/^9\d{8}$/.test(d['fut-celular']), 'El celular debe tener 9 dígitos y empezar con 9.');
  mark('fut-domicilio', d['fut-domicilio'].length < 4, 'Escribe tu domicilio.');
  mark('fut-correo', d['fut-correo'] && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d['fut-correo']), 'Revisa el correo electrónico.');
  mark('fut-motivo', d['fut-motivo'].length < 20, 'Explica brevemente el motivo de tu pedido.');
  return { errs, bad };
}

export function futText(d, p) {
  return `FORMULARIO ÚNICO DE TRÁMITE (FUT) – IESP «Manuel Antonio Hierro Pozo»
I. Trámite: ${p.name} (TUPA ${p.code})
II. Dirigido a: Director(a) General · Resuelve: ${p.auth}
III. Solicitante: ${d['fut-nombre']} · DNI ${d['fut-dni']} · ${d['fut-condicion']}${d['fut-programa'] ? ' · ' + d['fut-programa'] : ''}${d['fut-semestre'] ? ' · Semestre ' + d['fut-semestre'] : ''}
Domicilio: ${d['fut-domicilio']}, ${d['fut-distrito']} · Celular: ${d['fut-celular']}${d['fut-correo'] ? ' · ' + d['fut-correo'] : ''}
IV. Fundamentación: ${d['fut-motivo']}
V. Adjunta: ${[...d.docs, 'Recibo N° ' + (d['fut-recibo'] || '____') + ' por ' + d['fut-monto']].join('; ')}
Ayacucho, ${todayLong()}`;
}
