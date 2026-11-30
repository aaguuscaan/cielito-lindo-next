export function Hero() {
  return (
    <section className="hero" id="hero">
      <div className="hero__bg" id="hero-bg" />
      <div className="hero__content">
        <span className="hero__eyebrow">Villa Yacanto · Sierras de Córdoba</span>
        <h1 className="hero__title">
          Viví la <em>tranquilidad</em>
          <br />
          de las sierras
        </h1>
        <p className="hero__subtitle">
          Una cabaña diseñada para reconectar con lo esencial. Naturaleza, silencio y confort en un mismo
          lugar.
        </p>
        <div className="hero__actions">
          <a className="btn-primary" href="#disponibilidad">
            Reservar ahora
          </a>
          <a className="btn-secondary" href="#galeria">
            Ver galería
          </a>
        </div>
      </div>
      <div className="hero__scroll">
        <div className="scroll-line" />
        <span>Scroll</span>
      </div>
    </section>
  );
}
