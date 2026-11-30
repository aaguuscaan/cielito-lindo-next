import Image from 'next/image';

type Tone = 'dark' | 'light' | 'auto';

/**
 * Isotipo del logo (las sierras con el sol). Hay dos versiones del mismo dibujo:
 * trazo oscuro para fondos claros y trazo marfil para fondos oscuros.
 * Con tone="auto" se muestran las dos y el CSS elige según el fondo (ver .logo--auto).
 */
function Mark({ tone }: { tone: Tone }) {
  const variants = tone === 'auto' ? (['dark', 'light'] as const) : [tone];
  return (
    <>
      {variants.map((variant) => (
        <Image
          key={variant}
          className={`logo__mark logo__mark--${variant}`}
          src={`/logo/mark-${variant}.webp`}
          alt=""
          width={559}
          height={295}
          priority
        />
      ))}
    </>
  );
}

/** Logo para la barra de navegación y el panel: isotipo + "CIELITO LINDO". */
export function Logo({ tone = 'dark', withTagline = false }: { tone?: Tone; withTagline?: boolean }) {
  return (
    <span className={`logo logo--${tone}`}>
      <Mark tone={tone} />
      <span>
        <span className="logo__name">Cielito Lindo</span>
        {withTagline && <span className="logo__tagline">Villa Yacanto, Córdoba, Argentina</span>}
      </span>
    </span>
  );
}

/** Logo completo, tal como está diseñado (dibujo + nombre + ubicación). */
export function FullLogo({ tone = 'dark', width = 280 }: { tone?: 'dark' | 'light'; width?: number }) {
  return (
    <Image
      className="logo-full"
      src={`/logo/logo-${tone}.webp`}
      alt="Cielito Lindo — Villa Yacanto, Córdoba, Argentina"
      width={671}
      height={485}
      style={{ width, height: 'auto' }}
      priority
    />
  );
}
