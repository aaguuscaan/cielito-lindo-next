'use client';

import { useEffect, useState } from 'react';
import { getCabin } from '@/lib/firestore';
import type { Cabin } from '@/types';

// Varias secciones usan el documento de la cabaña (descripción, fotos, precios).
// Se pide una sola vez por visita a la página y se comparte entre ellas.
// El panel llama a invalidateCabin() al guardar, así al volver a la página se ven los cambios.
let cabinRequest: { promise: Promise<Cabin>; time: number } | null = null;
const MAX_AGE_MS = 30_000;

function loadCabin() {
  if (!cabinRequest || Date.now() - cabinRequest.time > MAX_AGE_MS) {
    const promise = getCabin().catch(() => {
      cabinRequest = null; // si falla, se reintenta la próxima vez
      return {} as Cabin;
    });
    cabinRequest = { promise, time: Date.now() };
  }
  return cabinRequest.promise;
}

/** Descarta los datos guardados: la próxima vez se vuelven a pedir a Firestore. */
export function invalidateCabin() {
  cabinRequest = null;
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
