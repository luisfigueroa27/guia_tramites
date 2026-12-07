/* Vista: página de la guía pública. Mismo HTML que index.html de v1; los datos los pone el controlador. */
import { Fragment, useEffect, useRef } from 'react';
import { useAcciones } from '../../controllers/AccionesGuia';
import { mqMobile, useGuia } from '../../controllers/GuiaContext';
import { useLista } from '../../controllers/ListaContext';
import { resultadosCatalogo } from '../../models/buscador';
import { money } from '../../models/formato';
import { ROUTES_VISIBLE, TIPOS, routeChain, routeCost, rutasDelPerfil } from '../../models/rutas';
import { paginate, totalCosto } from '../../models/tramite';
import Navbar from './Navbar';
import { Item, Pager } from './Partes';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function scrollToResults() {
  const nav = document.querySelector('.navbar'), head = document.querySelector('#catalogo .section-head'), res = document.querySelector('#results');
  if (!res) return;
  const fixedTop = (nav ? nav.offsetHeight : 0) + (head ? head.offsetHeight : 0) + 16;
  const y = res.getBoundingClientRect().top + window.scrollY - fixedTop;
  window.scrollTo({ top: y, behavior: reduceMotion() ? 'auto' : 'smooth' });
}

const EJEMPLOS = ['me quiero titular', 'jalé un curso', 'pagar menos matrícula', 'me cambio de instituto', 'mi nombre está mal escrito'];

function Hero({ inputRef }) {
  const { cambiar } = useGuia();
  const deb = useRef();
  const aplicar = (q) => cambiar({ q, cat: 'all', page: 1, moreOpen: false });
  const probar = (q) => {
    inputRef.current.value = q;
    cambiar({ q, cat: 'all' });
    setTimeout(() => {
      const target = document.querySelector('#results');
      const y = target.getBoundingClientRect().top + window.scrollY - 140;
      window.scrollTo({ top: y, behavior: reduceMotion() ? 'auto' : 'smooth' });
    }, 0);
  };
  return (
    <section className="hero" aria-labelledby="h1">
      <h1 id="h1">¿Qué trámite <em>necesitas</em> hacer?</h1>
      <p>Escríbelo con tus palabras. Te decimos cuánto cuesta, qué llevar, dónde empezar y cuánto demora, antes de que salgas de casa.</p>
      <div className="search">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          id="q" ref={inputRef} type="search" autoComplete="off" placeholder="Ej.: quiero dejar de estudiar un semestre" aria-label="Buscar trámite"
          onInput={(e) => { clearTimeout(deb.current); const v = e.target.value.trim(); deb.current = setTimeout(() => aplicar(v), 140); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(deb.current); aplicar(e.target.value.trim()); setTimeout(scrollToResults, 0); } }}
        />
      </div>
      <div className="tries"><span>Prueba:</span>
        {EJEMPLOS.map((q) => <button key={q} data-try={q} onClick={() => probar(q)}>{q}</button>)}
      </div>
    </section>
  );
}

function Perfiles() {
  const { catalogo, filtros, cambiar } = useGuia();
  return (
    <div className="profiles" id="profiles">
      {catalogo && catalogo.PROFILES.map((p) => (
        <button key={p.id} className="prof" data-prof={p.id} aria-pressed={filtros.profile === p.id} onClick={() => cambiar({ profile: p.id, cat: 'all' })}><b>{p.n}</b><span>{p.d}</span></button>
      ))}
    </div>
  );
}

function Catalogo({ inputRef }) {
  const { catalogo, error, cargar, filtros, cambiar, pageSize, movil } = useGuia();
  const acciones = useAcciones();
  const catsRef = useRef(null);
  const r = catalogo ? resultadosCatalogo(catalogo, { q: filtros.q, profile: filtros.profile, catSel: filtros.cat }) : null;

  // Si la categoría elegida ya no tiene resultados, vuelve a "Todas" (igual que v1)
  useEffect(() => { if (r && r.catActual !== filtros.cat) cambiar({ cat: r.catActual }); });

  // Cerrar el menú de categorías al tocar fuera de él; Escape también lo cierra
  useEffect(() => {
    const fuera = (e) => { if (filtros.catsOpen && !e.target.closest('#cats')) cambiar({ catsOpen: false }); };
    const esc = (e) => {
      if (e.key === 'Escape' && filtros.catsOpen && !document.body.classList.contains('modal-open')) { cambiar({ catsOpen: false }); document.querySelector('#cats .cats-toggle')?.focus(); }
    };
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', fuera); document.removeEventListener('keydown', esc); };
  }, [filtros.catsOpen, cambiar]);

  const onPage = (n) => { cambiar({ page: n }); setTimeout(scrollToResults, 0); };

  let contenido = null;
  if (error) {
    contenido = <div className="empty"><b>No se pudieron cargar los datos de los trámites.</b><br />Revisa tu conexión a internet y vuelve a intentarlo. Si el problema sigue, avisa a la oficina del instituto.<br /><button className="btn ghost sm" style={{ marginTop: 10 }} onClick={cargar}>Reintentar</button></div>;
  } else if (r) {
    const { res, ws, best, rest, shown } = r;
    if (!res) {
      const pg = paginate(shown, filtros.page, pageSize);
      contenido = <>{pg.slice.map((p) => <Item key={p.code} p={p} ws={ws} onOpen={acciones.showProc} />)}<Pager pg={pg} onPage={onPage} /></>;
    } else {
      const head = <div className="rinfo"><span>Resultados para “{filtros.q}”</span><button data-clear onClick={() => { inputRef.current.value = ''; cambiar({ q: '' }); }}>Limpiar búsqueda</button></div>;
      if (!shown.length) {
        contenido = <>{head}<div className="empty">No encontramos ese trámite. Prueba con otra palabra (por ejemplo “constancia”, “licencia” o “título”) o revisa las rutas frecuentes.</div></>;
      } else {
        const pg = paginate(rest, filtros.page, pageSize);
        const abierto = filtros.moreOpen || !(best.length && pg.cur === 1);
        contenido = (
          <>
            {head}
            {res.intent && <div className="answer" id="answer" tabIndex={-1}><span className="eyebrow">Entendimos que…</span><h3>{res.intent.t}</h3><p>{res.intent.a}</p></div>}
            {best.length > 0 && <><div className="group-label">{res.intent ? 'Estos son tus trámites' : 'Lo que mejor coincide'}</div>{best.map((p) => <Item key={p.code} p={p} extra="best" ws={ws} onOpen={acciones.showProc} />)}</>}
            {rest.length > 0 && (
              <details className="more" open={abierto} onToggle={(e) => { if (e.currentTarget.open !== abierto) cambiar({ moreOpen: e.currentTarget.open }); }}>
                <summary>Otros {rest.length} trámites que mencionan tus palabras</summary>
                <div className="results">{pg.slice.map((p) => <Item key={p.code} p={p} ws={ws} onOpen={acciones.showProc} />)}<Pager pg={pg} onPage={onPage} /></div>
              </details>
            )}
          </>
        );
      }
    }
  }

  const cats = r && (() => {
    const { CATS } = catalogo;
    const curName = r.catActual === 'all' ? 'Todas las categorías' : CATS[r.catActual].n;
    const curCount = r.catActual === 'all' ? r.base.length : r.counts[r.catActual];
    return (
      <>
        <button className="cats-toggle" data-catsmenu aria-expanded={!!filtros.catsOpen} aria-controls="catsList" onClick={() => cambiar((f) => ({ catsOpen: !f.catsOpen }))}>
          <span><small>Categoría</small><b>{curName}</b></span><span className="cats-count">{curCount}</span>
        </button>
        <div className="cats-list" id="catsList">
          <button className="cat" data-cat="all" aria-pressed={r.catActual === 'all'} onClick={() => elegirCat('all')}><span>Todas</span><small>{r.base.length}</small></button>
          {Object.keys(CATS).filter((k) => r.counts[k]).map((k) => (
            <button key={k} className="cat" data-cat={k} aria-pressed={r.catActual === k} onClick={() => elegirCat(k)}><span>{CATS[k].n}</span><small>{r.counts[k]}</small></button>
          ))}
        </div>
      </>
    );
  })();

  function elegirCat(k) {
    cambiar({ cat: k, page: 1, catsOpen: false });
    if (movil || mqMobile.matches) setTimeout(() => document.querySelector('#cats .cats-toggle')?.focus({ preventScroll: true }), 0);
  }

  return (
    <section className="section" aria-labelledby="h-cat" id="catalogo">
      <div className="section-head"><h2 id="h-cat">Todos los trámites</h2><span className="eyebrow" id="count">{r ? `${r.shown.length} de ${catalogo.PROC.length} trámites` : ''}</span></div>
      <div className="catalog">
        <nav className={'cats' + (filtros.catsOpen ? ' open' : '')} id="cats" aria-label="Categorías" ref={catsRef}>{cats}</nav>
        <div className="results" id="results" aria-live="polite">{contenido}</div>
      </div>
    </section>
  );
}

function Rutas() {
  const { catalogo, filtros, cambiar } = useGuia();
  const acciones = useAcciones();
  if (!catalogo) {
    return (
      <section className="section" aria-labelledby="h-rutas" id="rutas">
        <div className="section-head"><h2 id="h-rutas">Rutas frecuentes</h2><span className="eyebrow" id="routeCount">Trámites que suelen ir juntos</span></div>
        <p className="muted">Elige la situación que se parece a la tuya y te mostramos los trámites que necesitas, en qué orden y cuánto cuestan.</p>
        <div className="routes" id="routes" /><div className="routes-more" id="routesMore" />
      </section>
    );
  }
  const vis = rutasDelPerfil(catalogo.ROUTES, filtros.profile);
  const shown = filtros.allRoutes ? vis : vis.slice(0, ROUTES_VISIBLE);
  const extra = vis.length - ROUTES_VISIBLE;
  const cuenta = extra > 0 && !filtros.allRoutes ? `Las ${shown.length} más consultadas de ${vis.length}` : `${vis.length} ${vis.length === 1 ? 'ruta' : 'rutas'}`;
  const alternar = () => {
    const nuevo = !filtros.allRoutes;
    cambiar({ allRoutes: nuevo });
    if (!nuevo) setTimeout(() => document.querySelector('#rutas').scrollIntoView({ block: 'start' }), 0);
  };
  return (
    <section className="section" aria-labelledby="h-rutas" id="rutas">
      <div className="section-head"><h2 id="h-rutas">Rutas frecuentes</h2><span className="eyebrow" id="routeCount">{cuenta}</span></div>
      <p className="muted">Elige la situación que se parece a la tuya y te mostramos los trámites que necesitas, en qué orden y cuánto cuestan.</p>
      <div className="routes" id="routes">
        {vis.length ? shown.map(([r, i]) => {
          const ch = routeChain(r);
          return (
            <button key={r.id} className="route" data-route={i} onClick={() => acciones.showRoute(i)}>
              <span className={'route-kind k-' + r.k}>{TIPOS[r.k]}</span>
              <h3>{r.t}</h3><p>{r.d}</p>
              <div className="chain">
                {ch.groups.map((g, gi) => (
                  <Fragment key={gi}>
                    {gi > 0 && <i>{ch.between}</i>}
                    {g.codes.map((c, ci) => <Fragment key={c}>{ci > 0 && <i>{ch.inner}</i>}<span className="mono">{c}</span></Fragment>)}
                    {g.more > 0 && <span className="more-n">+{g.more}</span>}
                  </Fragment>
                ))}
              </div>
              <div className="route-foot"><span>{r.c.length} {r.c.length === 1 ? 'trámite' : 'trámites'}</span><b>{routeCost(r, catalogo.byCode)}</b></div>
            </button>
          );
        }) : <div className="empty">No hay rutas para este perfil. Elige “Ver todo” para ver todas.</div>}
      </div>
      <div className="routes-more" id="routesMore">
        {extra > 0 && <button className="btn ghost" data-routes-toggle aria-expanded={!!filtros.allRoutes} onClick={alternar}>{filtros.allRoutes ? 'Mostrar solo las más consultadas' : `Ver ${extra} ${extra === 1 ? 'ruta más' : 'rutas más'}`}</button>}
      </div>
    </section>
  );
}

function Dock() {
  const { catalogo } = useGuia();
  const lista = useLista();
  const acciones = useAcciones();
  const items = catalogo ? lista.codes.map((c) => catalogo.byCode[c]).filter(Boolean) : [];
  const total = totalCosto(items);
  return (
    <div className="dock" id="dock" hidden={!items.length}>
      <div className="dock-left"><b id="dockTotal">{money(total) === 'Gratuito' ? 'S/ 0.00' : money(total)}</b><span id="dockCount">{items.length + (items.length === 1 ? ' trámite en tu lista' : ' trámites en tu lista')}</span></div>
      <button className="btn" id="openList" onClick={acciones.showList}>Ver mi lista</button>
    </div>
  );
}

export default function GuiaPage() {
  const { catalogo } = useGuia();
  const acciones = useAcciones();
  const inputRef = useRef(null);
  const abierto = useRef(false);

  // Enlace directo: #constancia-de-estudios, #t5.4 (v1), #5.4 o #ruta-dejar-estudiar
  useEffect(() => {
    if (!catalogo || abierto.current) return;
    abierto.current = true;
    const h = decodeURIComponent(window.location.hash.slice(1));
    if (!h) return;
    const code = h.replace(/^t(?=[\dM])/, '');
    if (catalogo.byCode[code]) return acciones.showProc(code);
    if (catalogo.bySlug[h]) return acciones.showProc(catalogo.bySlug[h].code);
    const ri = catalogo.ROUTES.findIndex((r) => 'ruta-' + r.id === h);
    if (ri >= 0) acciones.showRoute(ri);
  }, [catalogo, acciones]);

  // "/" enfoca el buscador desde cualquier parte de la página
  useEffect(() => {
    const fn = (e) => {
      if (document.body.classList.contains('modal-open')) return;
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); inputRef.current?.focus(); }
    };
    document.addEventListener('keydown', fn);
    return () => document.removeEventListener('keydown', fn);
  }, []);

  return (
    <>
      <Navbar />
      <div className="wrap">
        <div id="inicio">
          <header className="top">
            <div className="brand">
              <div className="seal" aria-hidden="true">MAHP</div>
              <div><b>IESP Manuel Antonio Hierro Pozo</b><span>Guía de trámites · TUPA 2026</span></div>
            </div>
            <span className="proto">Prototipo de propuesta</span>
          </header>
          <Hero inputRef={inputRef} />
        </div>

        <section className="section" aria-labelledby="h-perfil">
          <div className="section-head"><h2 id="h-perfil">¿Quién eres?</h2><span className="eyebrow">Filtra por tu situación</span></div>
          <Perfiles />
        </section>

        <Catalogo inputRef={inputRef} />
        <Rutas />

        <section className="section" aria-labelledby="h-gl" id="glosario">
          <div className="section-head"><h2 id="h-gl">¿Qué significa?</h2><span className="eyebrow">Siglas que aparecen en los requisitos</span></div>
          <div className="gloss" id="gloss">{catalogo && catalogo.GLOSS.map((g) => <div className="term" key={g[0]}><b>{g[0]}</b><p>{g[1]}</p></div>)}</div>
        </section>

        <section className="section" aria-labelledby="h-vis">
          <div className="section-head"><h2 id="h-vis">Si tienes que ir en persona</h2></div>
          <div className="visit">
            <div><b>Dirección</b><span>Av. Universitaria N° 120, Ayacucho</span></div>
            <div><b>Horario de atención</b><span>Lunes a viernes, 7:30–13:45 y 14:30–20:45</span></div>
            <div><b>Orden recomendado</b><span>Primero Caja (pago), luego Mesa de partes con tu recibo y el FUT</span></div>
            <div className="visit-fut"><b>¿Necesitas el FUT?</b><span>Llénalo en línea y llévalo impreso.</span><button className="btn" data-fut="5.4" onClick={() => catalogo && acciones.showFUT('5.4')}>Llenar FUT</button></div>
          </div>
        </section>

        <footer>Prototipo elaborado a partir del Texto Único de Procedimientos Administrativos (TUPA) 2026 del instituto, con UIT de referencia S/ {catalogo ? catalogo.UIT.toLocaleString('en-US') : '5,500'}, y del Manual de Procesos Académicos (MPA) 2025–2031, que aporta los requisitos detallados y el recorrido interno de cada proceso. Cuando ambos documentos difieren en un monto, la guía muestra el del TUPA y avisa la diferencia. Montos, plazos y requisitos deben validarse con la Unidad Administrativa antes de publicarse. Los plazos están en días hábiles; la fecha estimada no descuenta feriados.</footer>
      </div>
      <Dock />
    </>
  );
}
