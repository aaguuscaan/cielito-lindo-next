'use client';

import { useEffect, useState } from 'react';
import { getCabin } from '@/lib/firestore';
import type { Cabin } from '@/types';

// Varias secciones usan el documento de la cabaña (descripción, fotos, precios).
// Se pide una sola vez y se comparte.
let cabinRequest: Promise<Cabin> | null = null;

function loadCabin() {
  cabinRequest ??= getCabin().catch(() => {
    cabinRequest = null; // si falla, se reintenta la próxima vez
    return {};
  });
  return cabinRequest;
}

/** Datos de la cabaña editables desde el panel. `null` mientras cargan. */
export function useCabin() {
  const [cabin, setCabin] = useState<Cabin | null>(null);
  useEffect(() => {
    let active = true;
    loadCabin().then((value) => active && setCabin(value));
    return () => {
      active = false;
    };
  }, []);
  return cabin;
}
