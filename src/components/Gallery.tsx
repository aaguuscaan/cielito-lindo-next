'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { useCabin } from '@/hooks/useCabin';
import { normalizeImages } from '@/lib/firestore';

interface Photo {
  src: string;
  alt: string;
  width: number;
  height: number;
}

// Fotos que vienen con el sitio. Las que sube la administradora desde el panel se agregan al final.
const BASE_PHOTOS: Photo[] = [
  {
    src: '/images/cabins1.jpg',
    alt: 'Comedor con ventanales y vista a las sierras',
    width: 2000,
    height: 1126,
  },
  { src: '/images/cabins3.jpg', alt: 'Cocina con isla de madera y banquetas', width: 1126, height: 2000 },
  {
    src: '/images/cabin6.jpg',
    alt: 'Árbol bajo la Vía Láctea frente a la cabaña',
    width: 1280,
    height: 1920,
  },
  {
    src: '/images/cabins4.jpg',
    alt: 'Living y comedor con techo de vigas de madera',
    width: 1126,
    height: 2000,
  },
  {
    src: '/images/cabins5.jpg',
    alt: 'Atardecer naranja sobre los cerros de Villa Yacanto',
    width: 1126,
    height: 2000,
  },
  { src: '/images/cabins2.jpg', alt: 'Cielo nocturno estrellado sobre las lomas', width: 1280, height: 1920 },
];

export function Gallery() {
  const cabin = useCabin();
  const uploaded: Photo[] = normalizeImages(cabin?.imagenes).map((image, index) => ({
    src: image.url,
    alt: `Foto de Cielito Lindo ${index + 1}`,
    width: 1200,
    height: 900,
  }));
  const photos = [...BASE_PHOTOS, ...uploaded];

  const [active, setActive] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);

  const move = useCallback(
    (delta: number) =>
      setActive((value) => (value === null ? null : (value + delta + photos.length) % photos.length)),
    [photos.length],
  );

  const close = useCallback(() => {
    setActive(null);
    lastTrigger.current?.focus();
  }, []);

  // Teclado: Escape cierra, flechas cambian de foto. Mientras está abierto, la página no scrollea.
  useEffect(() => {
    if (active === null) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    };
    addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [active, close, move]);

  const current = active !== null ? photos[active] : null;

  return (
    <section className="section section--alt" id="galeria">
      <div className="container">
        <div className="section-head reveal">
          <span className="eyebrow">Galería</span>
          <h2 className="title">
            Sentí el <em>ambiente</em>
          </h2>
          <p className="lead">
            Espacios interiores, el entorno y el cielo de Villa Yacanto. Tocá una foto para verla más grande.
          </p>
        </div>

        <div className="gallery">
          {photos.map((photo, index) => (
            <button
              className="gallery__item reveal"
              key={photo.src}
              onClick={(event) => {
                lastTrigger.current = event.currentTarget;
                setActive(index);
              }}
              aria-label={`Ampliar: ${photo.alt}`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                sizes="(max-width: 600px) 100vw, (max-width: 960px) 50vw, 33vw"
              />
              <span className="gallery__zoom" aria-hidden="true">
                <Expand size={16} />
              </span>
            </button>
          ))}
        </div>
      </div>

      {current && active !== null && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Foto ampliada"
          onClick={(event) => event.target === event.currentTarget && close()}
        >
          <button
            ref={closeRef}
            className="lightbox__btn lightbox__close"
            onClick={close}
            aria-label="Cerrar"
          >
            <X size={22} />
          </button>
          <button
            className="lightbox__btn lightbox__prev"
            onClick={() => move(-1)}
            aria-label="Foto anterior"
          >
            <ChevronLeft size={24} />
          </button>
          <Image
            className="lightbox__img"
            src={current.src}
            alt={current.alt}
            width={current.width}
            height={current.height}
            sizes="100vw"
          />
          <button
            className="lightbox__btn lightbox__next"
            onClick={() => move(1)}
            aria-label="Foto siguiente"
          >
            <ChevronRight size={24} />
          </button>
          <span className="lightbox__counter">
            {active + 1} / {photos.length}
          </span>
        </div>
      )}
    </section>
  );
}
