const services = [
  ['📶', 'WiFi de alta velocidad'],
  ['🏊', 'Pileta privada'],
  ['🔥', 'Asador con parrilla'],
  ['🍳', 'Cocina equipada'],
  ['🚗', 'Estacionamiento'],
  ['❄️', 'Aire acondicionado'],
  ['🌡️', 'Calefacción'],
  ['📺', 'Smart TV 4K'],
  ['⛰️', 'Vista a las sierras'],
];
export function Services() {
  return (
    <section id="servicios">
      <div className="section-inner">
        <div className="fade-up" style={{ textAlign: 'center', maxWidth: 600, margin: '0 auto 1rem' }}>
          <span className="section-label">Servicios</span>
          <h2 className="section-title">
            Todo lo que <em>necesitás</em>
          </h2>
          <p className="section-subtitle" style={{ margin: '0 auto' }}>
            Equipada con todo para que solo tengas que llegar y disfrutar.
          </p>
        </div>
        <div className="services-grid">
          {services.map(([icon, name], index) => (
            <article className={`service-card fade-up fade-up-delay-${(index % 3) + 1}`} key={name}>
              <div className="service-card__icon">{icon}</div>
              <div className="service-card__name">{name}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
