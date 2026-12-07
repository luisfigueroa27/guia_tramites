/* Vista: marco de las pantallas nuevas (misma barra de navegación y ancho que la guía). */
import Navbar from '../guia/Navbar';

export default function MarcoApp({ children, ancho = 'max-w-[1180px]' }) {
  return (
    <>
      <Navbar enGuia={false} />
      <main className={`ui-nueva ${ancho} mx-auto pt-6`}>{children}</main>
    </>
  );
}
