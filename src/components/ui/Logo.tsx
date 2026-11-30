/** Isotipo de la carpeta de diseño: el sol saliendo detrás de las sierras, en trazo fino. */
export function LogoMark({ className = 'logo__mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 40" fill="none" aria-hidden="true">
      <path d="M24 26a8 8 0 0 1 16 0" stroke="#c9ab7c" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M2 27c8-7 14-10 21-7 5 2 9 1 13-3 6-6 13-6 26 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M6 32c9-4 16-5 24-2 7 2 12 1 18-2 4-2 8-2 13 0"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity=".75"
      />
      <path
        d="M14 36c8-2 15-2 22 0 6 1 11 1 16-1"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        opacity=".5"
      />
    </svg>
  );
}

/** Logo completo: isotipo + "CIELITO LINDO" (+ ubicación opcional). */
export function Logo({ withTagline = false }: { withTagline?: boolean }) {
  return (
    <span className="logo">
      <LogoMark />
      <span>
        <span className="logo__name">Cielito Lindo</span>
        {withTagline && <span className="logo__tagline">Villa Yacanto, Córdoba, Argentina</span>}
      </span>
    </span>
  );
}
