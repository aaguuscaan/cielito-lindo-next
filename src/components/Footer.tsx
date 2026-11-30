import { FullLogo } from '@/components/ui/Logo';
import { SITE, whatsappLink } from '@/lib/site';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <FullLogo tone="light" width={220} />
            <p className="footer__desc">
              Una cabaña en las Sierras de Córdoba para reconectar con la naturaleza, el silencio y lo que
              realmente importa.
            </p>
          </div>
          <nav aria-label="Secciones">
            <div className="footer__heading">Navegación</div>
            <ul className="footer__links">
              <li>
                <a href="#sobre">Sobre nosotros</a>
              </li>
              <li>
                <a href="#galeria">Galería</a>
              </li>
              <li>
                <a href="#servicios">Servicios</a>
              </li>
              <li>
                <a href="#disponibilidad">Reservas</a>
              </li>
              <li>
                <a href="#resenas">Reseñas</a>
              </li>
            </ul>
          </nav>
          <div>
            <div className="footer__heading">Contacto</div>
            <ul className="footer__links">
              <li>
                <a
                  href={whatsappLink('¡Hola! Quería consultar por Cielito Lindo.')}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp
                </a>
              </li>
              <li>
                <a href={`mailto:${SITE.email}`}>Email</a>
              </li>
              <li>
                <a href="#ubicacion">Cómo llegar</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer__bottom">
          <span>
            © {new Date().getFullYear()} {SITE.name}. Todos los derechos reservados.
          </span>
          <span>{SITE.address}</span>
        </div>
      </div>
    </footer>
  );
}
