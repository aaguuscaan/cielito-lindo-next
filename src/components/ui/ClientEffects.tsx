'use client';

import { useEffect } from 'react';

/** Efectos de la página: oculta el loader y anima la aparición de los bloques con .reveal. */
export function ClientEffects() {
  useEffect(() => {
    // El loader se oculta apenas la página está lista (con un tope corto, para no hacer esperar).
    const loader = document.getElementById('page-loader');
    const hideLoader = () => loader?.classList.add('hidden');
    const timeout = window.setTimeout(hideLoader, 900);
    if (document.readyState === 'complete') hideLoader();
    else window.addEventListener('load', hideLoader, { once: true });

    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    );
    const observeAll = () =>
      document.querySelectorAll('.reveal:not(.visible)').forEach((element) => observer.observe(element));
    observeAll();
    // Algunos bloques aparecen después (reseñas, galería): se observan también.
    const mutations = new MutationObserver(observeAll);
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      clearTimeout(timeout);
      window.removeEventListener('load', hideLoader);
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);
  return null;
}
