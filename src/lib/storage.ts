'use client';

import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './firebase';
import type { CabinImage } from '@/types';

/** Igual que el límite de storage.rules. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** Devuelve un mensaje de error si el archivo no se puede subir, o null si está bien. */
export function validateImageFile(file: File): string | null {
  if (!file.type.startsWith('image/')) return 'El archivo tiene que ser una imagen (JPG, PNG o WEBP).';
  if (file.size > MAX_IMAGE_BYTES) return 'La imagen no puede pesar más de 10 MB.';
  return null;
}

/** Sube una foto a cabins/ y avisa el progreso (0 a 100). */
export function uploadCabinImage(file: File, onProgress?: (percent: number) => void): Promise<CabinImage> {
  // Nombre sin espacios ni caracteres raros, con la fecha adelante para que no se repita.
  const safeName = file.name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w.-]+/g, '-')
    .toLowerCase();
  const path = `cabins/${Date.now()}-${safeName}`;
  const objectRef = ref(storage, path);
  const task = uploadBytesResumable(objectRef, file, { contentType: file.type });

  return new Promise((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => onProgress?.(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)),
      reject,
      async () => resolve({ url: await getDownloadURL(objectRef), path }),
    );
  });
}

/** Borra la foto de Storage. Si ya no existía, no es un error. */
export async function deleteCabinImage(path: string) {
  if (!path) return;
  try {
    await deleteObject(ref(storage, path));
  } catch (error) {
    if ((error as { code?: string }).code !== 'storage/object-not-found') throw error;
  }
}
