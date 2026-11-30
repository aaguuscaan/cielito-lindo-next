import { Car, Clock, MapPin } from 'lucide-react';
import { SITE } from '@/lib/site';

const MAP_SRC = `https://www.google.com/maps?q=${encodeURIComponent(SITE.mapQuery)}&z=13&output=embed`;
const DIRECTIONS = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(SITE.mapQuery)}`;

export function Location() {
  return (
    <section className="section section--alt" id="ubicacion">
      <div className="container">
        <div className="section-head section-head--center reveal">
          <span className="eyebrow">Ubicación</span>
          <h2 className="title">
            Dónde <em>estamos</em>
          </h2>
          <p className="lead">Villa Yacanto, Sierras de Córdoba. En el corazón del Valle de Calamuchita.</p>
        </div>

        <div className="location">
          <div className="map reveal">
            <iframe
              src={MAP_SRC}
              title="Mapa de Villa Yacanto, Córdoba"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="card place reveal">
            <div className="place__row">
              <MapPin size={22} strokeWidth={1.5} aria-hidden="true" />
              <div>
                <strong>Villa Yacanto, Córdoba</strong>
                <span>Argentina</span>
              </div>
            </div>
            <div className="place__row">
              <Clock size={22} strokeWidth={1.5} aria-hidden="true" />
              <div>
                <strong>A 2 horas de la ciudad de Córdoba</strong>
                <span>Por la ruta 5 hasta Santa Rosa de Calamuchita y luego hacia Yacanto.</span>
              </div>
            </div>
            <div className="place__row">
              <Car size={22} strokeWidth={1.5} aria-hidden="true" />
              <div>
                <strong>Estacionamiento en la cabaña</strong>
                <span>Llegás en auto y lo dejás en el predio.</span>
              </div>
            </div>
            <a className="btn btn--olive" href={DIRECTIONS} target="_blank" rel="noreferrer">
              Cómo llegar
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
