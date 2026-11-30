import Image from 'next/image';
import {
  AirVent,
  CarFront,
  ChefHat,
  Flame,
  MountainSnow,
  Thermometer,
  Tv,
  Waves,
  Wifi,
  type LucideIcon,
} from 'lucide-react';

// Los mismos servicios e íconos de línea que el MVP y el UI kit de la carpeta de diseño.
const SERVICES: [LucideIcon, string][] = [
  [Wifi, 'WiFi de alta velocidad'],
  [Waves, 'Pileta privada'],
  [Flame, 'Asador con parrilla'],
  [ChefHat, 'Cocina equipada'],
  [CarFront, 'Estacionamiento'],
  [AirVent, 'Aire acondicionado'],
  [Thermometer, 'Calefacción'],
  [Tv, 'Smart TV 4K'],
  [MountainSnow, 'Vista a las sierras'],
];

export function Services() {
  return (
    <section className="section" id="servicios">
      <div className="container">
        <div className="section-head section-head--center reveal">
          <span className="eyebrow">Servicios</span>
          <h2 className="title">
            Todo lo que <em>necesitás</em>
          </h2>
          <p className="lead">Equipada para que solo tengas que llegar y disfrutar.</p>
        </div>

        <div className="services">
          <ul className="services__grid">
            {SERVICES.map(([Icon, name]) => (
              <li className="service reveal" key={name}>
                <Icon size={28} strokeWidth={1.4} aria-hidden="true" />
                <span>{name}</span>
              </li>
            ))}
          </ul>
          <div className="services__photo reveal">
            <Image
              src="/images/cabins5.jpg"
              alt="Atardecer sobre los cerros de Villa Yacanto"
              fill
              sizes="(max-width: 960px) 100vw, 40vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
