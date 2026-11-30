import Image from 'next/image';

export function Hero() {
  return (
    <section className="hero" id="inicio">
      <Image className="hero__bg" src="/images/hero.jpg" alt="" fill priority sizes="100vw" quality={80} />
      <div className="hero__content">
        <span className="eyebrow">Villa Yacanto · Sierras de Córdoba</span>
        <h1 className="hero__title">
          Viví la <em>tranquilidad</em> de las sierras
        </h1>
        <p className="hero__subtitle">
          Una cabaña para hasta seis personas, pensada para reconectar con lo esencial: naturaleza, silencio y
          confort en un mismo lugar.
        </p>
        <div className="hero__actions">
          <a className="btn btn--primary" href="#disponibilidad">
            Reservar ahora
          </a>
          <a className="btn btn--ghost" href="#galeria">
            Ver galería
          </a>
        </div>
      </div>
      <span className="hero__scroll" aria-hidden="true">
        Scroll
      </span>
    </section>
  );
}
