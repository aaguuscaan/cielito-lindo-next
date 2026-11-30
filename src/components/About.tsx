'use client';

import Image from 'next/image';
import { Mountain, Trees, Users } from 'lucide-react';
import { useCabin } from '@/hooks/useCabin';

const DEFAULT_DESCRIPTION =
  'Una cabaña de montaña en Villa Yacanto, rodeada de naturaleza y con vista a las Sierras de Córdoba. Cada detalle está pensado para que tu estadía sea tranquila, cómoda y memorable.';

const FEATURES = [
  { Icon: Mountain, title: 'Vista a las sierras', text: 'Amaneceres y atardeceres únicos' },
  { Icon: Users, title: 'Hasta 6 personas', text: 'Espacio amplio para familias y amigos' },
  { Icon: Trees, title: 'Entorno natural', text: 'Arroyos, senderos y cielo estrellado' },
];

export function About() {
  const cabin = useCabin();
  // La descripción la edita la administradora desde el panel.
  const description = cabin?.descripcion?.trim() || DEFAULT_DESCRIPTION;

  return (
    <section className="section" id="sobre">
      <div className="container about">
        <div className="about__media reveal">
          <Image
            src="/images/aboutimg.jpg"
            alt="Atardecer sobre las sierras con un caballo pastando frente a la cabaña"
            width={1126}
            height={2000}
            sizes="(max-width: 960px) 100vw, 45vw"
          />
          <div className="about__badge">
            <strong>6</strong>
            <span>Huéspedes</span>
          </div>
        </div>

        <div className="reveal">
          <span className="eyebrow">Sobre la cabaña</span>
          <h2 className="title">
            Un refugio <em>único</em> en las sierras
          </h2>
          <div className="divider" />
          <p className="lead about__text">{description}</p>
          <ul className="features">
            {FEATURES.map(({ Icon, title, text }) => (
              <li className="feature" key={title}>
                <span className="feature__icon">
                  <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
