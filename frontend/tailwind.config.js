/** Tailwind solo para las pantallas nuevas (login, Mis trámites, panel).
 *  preflight: false → no se aplica el reset de Tailwind, así la guía pública se ve igual que en v1.
 *  Los colores y fuentes apuntan a las variables de estilos.css, así que respetan el modo oscuro. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        fondo: 'var(--bg)', superficie: 'var(--surface)', hundido: 'var(--sunk)', linea: 'var(--line)',
        tinta: 'var(--ink)', apagado: 'var(--muted)', navy: 'var(--navy)', 'navy-suave': 'var(--navy-soft)',
        azafran: 'var(--saffron)', 'azafran-tinta': 'var(--saffron-ink)', 'azafran-suave': 'var(--saffron-soft)',
        caja: 'var(--caja)', 'caja-suave': 'var(--caja-soft)', mesa: 'var(--mesa)', 'mesa-suave': 'var(--mesa-soft)',
        oficina: 'var(--oficina)', 'oficina-suave': 'var(--oficina-soft)',
      },
      fontFamily: { display: 'var(--display)', cuerpo: 'var(--body)', mono: 'var(--mono)' },
      boxShadow: { suave: 'var(--shadow)' },
    },
  },
  plugins: [],
};
