/* Pruebas de la lógica pura portada de app.js v1 (principio VIII). Datos reales de /data. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { construirCatalogo } from './catalogo';
import { markSegments, resultadosCatalogo, search } from './buscador';
import { money, sumarDiasHabiles } from './formato';
import { routeCost } from './rutas';
import { futValidate } from './fut';
import { avanceEstado } from './registro';
import { paginate, reqsOf, stepsFor } from './tramite';

const leer = (f) => JSON.parse(readFileSync(new URL(`../../../data/${f}.json`, import.meta.url)));

// Respuesta equivalente a GET /api/guia, armada desde los JSON originales
function guiaDesdeJson() {
  const t = leer('tramites'), conf = leer('configuracion'), mpa = leer('mpa');
  const tramites = t.tramites.map((x, i) => ({ id: i + 1, ...x, soloMpa: false }));
  mpa.procesos.filter((m) => m.tramite).forEach((m) => tramites.push({
    id: tramites.length + 1, codigo: m.tramite.codigo, nombre: m.tramite.nombre, requisitos: m.requisitos, porcentajeUIT: 0,
    costo: m.costo, plazoDias: m.plazoDias, inicio: m.tramite.inicio, resuelve: m.tramite.resuelve, categoria: m.tramite.categoria, soloMpa: true,
  }));
  return {
    uit: t.uit, categorias: conf.categorias, perfiles: conf.perfiles, programas: conf.programas, semestres: conf.semestres, tramites,
    mpa: { ...mpa, procesos: mpa.procesos.map((m) => ({ ...m, tupa: m.tramite ? [m.tramite.codigo] : m.tupa })) },
    rutas: leer('rutas').rutas, glosario: leer('glosario').terminos, buscador: leer('buscador'),
  };
}
const cat = construirCatalogo(guiaDesdeJson());

describe('catálogo (RF-02)', () => {
  it('incluye los 92 trámites del TUPA y los 2 solo del MPA', () => {
    expect(cat.PROC.length).toBe(94);
    expect(cat.PROC.filter((p) => p.onlyMPA).map((p) => p.code)).toEqual(['M16.1', 'M16.2']);
  });
  it('vincula el proceso MPA y usa sus requisitos detallados (RF-04)', () => {
    const p = cat.byCode['1.1'];
    expect(p.mpa.id).toBe('1a');
    expect(reqsOf(p)[0]).toMatch(/FUT/);
  });
  it('genera direcciones legibles únicas', () => {
    expect(cat.byCode['5.4'].slug).toBe('constancia-de-estudios');
    expect(new Set(cat.PROC.map((p) => p.slug)).size).toBe(cat.PROC.length);
  });
});

describe('buscador (RF-03)', () => {
  it('detecta la intención "jalé un curso" y recomienda sus trámites', () => {
    const r = resultadosCatalogo(cat, { q: 'jalé un curso', profile: 'todos', catSel: 'all' });
    expect(r.res.intent.t).toBe('Desaprobaste una unidad didáctica');
    expect(r.best.map((p) => p.code)).toEqual(['M16.2', '8.1', '2.6']);
  });
  it('un código exacto tiene el mayor puntaje', () => {
    expect(search('5.4', cat).scored[0].p.code).toBe('5.4');
  });
  it('sin palabras útiles no busca', () => {
    expect(search('quiero hacer', cat)).toBeNull();
  });
  it('resalta sin importar tildes', () => {
    expect(markSegments('Constancia de Estudios', ['estudio'])).toEqual([['Constancia de ', false], ['Estudio', true], ['s', false]]);
  });
  it('filtra por perfil y vuelve a "Todas" si la categoría queda vacía', () => {
    const r = resultadosCatalogo(cat, { q: '', profile: 'postulante', catSel: 'titulo' });
    expect(r.catActual).toBe('all');
    expect(r.shown.every((p) => cat.CATS[p.cat].p.includes('postulante'))).toBe(true);
  });
});

describe('cálculos', () => {
  it('montos como en v1', () => {
    expect(money(0)).toBe('Gratuito');
    expect(money(10)).toBe('S/ 10.00');
    expect(money('Según MINEDU')).toBe('Según MINEDU');
  });
  it('días hábiles saltan el fin de semana (RF-20)', () => {
    const viernes = new Date(2026, 11, 4); // 4 de diciembre de 2026, viernes
    expect(sumarDiasHabiles(1, viernes).getDate()).toBe(7);
    expect(sumarDiasHabiles(5, viernes).getDate()).toBe(11);
  });
  it('costo estimado de la ruta "Me quiero titular"', () => {
    const r = cat.ROUTES.find((x) => /titular/i.test(x.t));
    expect(routeCost(r, cat.byCode)).toMatch(/^S\/ [\d,.]+/);
  });
  it('pasos de un trámite gratuito', () => {
    const p = cat.PROC.find((x) => x.cost === 0);
    expect(stepsFor(p).map((s) => s[0])).toContain('No pagas nada');
  });
  it('paginación con saltos', () => {
    const pg = paginate([...Array(40).keys()], 5, 5);
    expect(pg.nums).toEqual([1, '…', 4, 5, 6, '…', 8]);
    expect(pg.slice).toEqual([20, 21, 22, 23, 24]);
  });
});

describe('FUT y registros', () => {
  it('valida DNI, celular y motivo', () => {
    const d = { 'fut-nombre': 'Quispe Ana', 'fut-dni': '123', 'fut-celular': '812345678', 'fut-domicilio': 'Jr. Lima', 'fut-correo': '', 'fut-motivo': 'corto' };
    const r = futValidate(d);
    expect(r.errs).toHaveLength(3);
    expect(r.bad['fut-dni']).toBe(true);
  });
  it('avance del estado', () => {
    expect(avanceEstado('por_iniciar')).toBe(0);
    expect(avanceEstado('finalizado')).toBe(100);
    expect(avanceEstado('cancelado')).toBe(0);
  });
});
