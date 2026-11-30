import Image from 'next/image';
export function About() {
  return (
    <section id="sobre">
      <div className="section-inner">
        <div className="about-grid">
          <div className="about-image-wrap fade-up">
            <Image
              src="/images/aboutimg.jpg"
              alt="Cielito Lindo — Vista exterior"
              width={1000}
              height={1250}
            />
            <div className="about-badge">
              <span className="about-badge__num">★ 5.0</span>
              <span className="about-badge__text">Huéspedes felices</span>
            </div>
          </div>
          <div className="fade-up fade-up-delay-2">
            <span className="section-label">Sobre la cabaña</span>
            <h2 className="section-title">
              Un refugio <em>único</em>
              <br />
              en las sierras
            </h2>
            <div className="divider" />
            <p className="section-subtitle" id="cabin-description">
              Una cabaña de montaña diseñada para reconectar con lo esencial. Rodeada de naturaleza, con
              vistas únicas a las Sierras de Córdoba. Cada detalle fue pensado para que tu estadía sea una
              experiencia memorable.
            </p>
            <div className="about-features">
              {[
                ['🌄', 'Vistas únicas', 'Panorama 360° a las sierras'],
                ['🏡', 'Hasta 6 personas', 'Espacio amplio y cómodo'],
                ['🌿', 'Entorno natural', 'Bosques y quebradas cercanas'],
              ].map(([icon, title, text]) => (
                <div className="about-feature" key={title}>
                  <span className="about-feature__icon">{icon}</span>
                  <div className="about-feature__text">
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
