'use client';

import { deleteObject, ref } from 'firebase/storage';
import { storage } from './firebase';

// Las fotos nuevas de la galería se guardan en Cloudinary (src/lib/cloudinary.ts).
// Esto queda para borrar las que se habían subido antes a Firebase Storage.

/** Borra una foto de Firebase Storage. Si ya no existía, no es un error. */
export async function deleteCabinImage(path: string) {
  try {
    await deleteObject(ref(storage, path));
  } catch (error) {
    if ((error as { code?: string }).code !== 'storage/object-not-found') throw error;
  }
}
