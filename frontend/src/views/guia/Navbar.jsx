/* Vista: barra de navegación fija (misma de v1, con un enlace más para la cuenta). */
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../controllers/AuthContext';

const IconoCuenta = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ display: 'block' }}>
    <circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </svg>
);

/** Enlace de la cuenta: texto en escritorio y un ícono en celular (para no desbordar la barra). */
function EnlaceCuenta() {
  const { usuario, esAdmin, listo } = useAuth();
  let to = '/ingresar', texto = 'Ingresar';
  if (usuario && !listo) { to = '/cambiar-password'; texto = 'Mi cuenta'; }
  else if (usuario && esAdmin) { to = '/admin'; texto = 'Panel admin'; }
  else if (usuario) { to = '/mis-tramites'; texto = 'Mis trámites'; }
  return (
    <li><Link to={to} data-cuenta aria-label={texto} title={texto}>
      <span className="nav-full">{texto}</span><span className="nav-short"><IconoCuenta /></span>
    </Link></li>
  );
}

/** En la guía los enlaces apuntan a secciones (#catalogo); en las demás páginas, a la guía (/#catalogo). */
export default function Navbar({ enGuia = true }) {
  const pre = enGuia ? '' : '/';

  // Resalta el enlace de la sección que se está viendo
  useEffect(() => {
    if (!enGuia) return undefined;
    const navLinks = [...document.querySelectorAll('.navbar-links a[href^="#"]')];
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.removeAttribute('aria-current'));
        const link = document.querySelector(`.navbar-links a[href="#${entry.target.id}"]`);
        if (link) link.setAttribute('aria-current', 'location');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    navLinks.forEach((a) => {
      const section = document.querySelector(a.getAttribute('href'));
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, [enGuia]);

  return (
    <nav className="navbar" aria-label="Secciones de la página">
      <div className="navbar-inner">
        <ul className="navbar-links">
          <li><a href={pre + '#inicio'}>Inicio</a></li>
          <li><a href={pre + '#catalogo'}><span className="nav-full">Todos los trámites</span><span className="nav-short">Trámites</span></a></li>
          <li><a href={pre + '#rutas'}><span className="nav-full">Rutas frecuentes</span><span className="nav-short">Rutas</span></a></li>
          <li><a href={pre + '#glosario'}>Glosario</a></li>
          <EnlaceCuenta />
        </ul>
      </div>
    </nav>
  );
}
