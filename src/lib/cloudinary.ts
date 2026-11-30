'use client';

import type { User } from 'firebase/auth';
import type { CabinImage } from '@/types';

/** true si el sitio tiene configurada la cuenta de Cloudinary. */
export const cloudinaryEnabled = !!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

/** Límite propio de la galería (el plan gratis de Cloudinary acepta hasta 10 MB por foto). */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** Devuelve un mensaje de error si el archivo no se puede subir, o null si está bien. */
export function validateImageFile(file: File): string | null {
  if (!file.type.startsWith('image/')) return 'El archivo tiene que ser una imagen (JPG, PNG o WEBP).';
  if (file.size > MAX_IMAGE_BYTES) return 'La imagen no puede pesar más de 10 MB.';
  return null;
}

async function authHeaders(user: User) {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` };
}

async function errorFrom(response: Response) {
  const data = await response.json().catch(() => ({}));
  return new Error(data.error ?? 'Error de Cloudinary');
}

/**
 * Sube una foto a Cloudinary y avisa el progreso (0 a 100).
 * 1. Le pide al servidor una firma (solo la da si el usuario es admin).
 * 2. Sube el archivo directo a Cloudinary con esa firma.
 */
export async function uploadToCloudinary(
  file: File,
  user: User,
  onProgress?: (percent: number) => void,
): Promise<CabinImage> {
  const signResponse = await fetch('/api/cloudinary', { method: 'POST', headers: await authHeaders(user) });
  if (!signResponse.ok) throw await errorFrom(signResponse);
  const { cloudName, apiKey, timestamp, signature, folder } = await signResponse.json();

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  form.append('folder', folder);

  // XMLHttpRequest (y no fetch) porque es la forma de saber el progreso de la subida.
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      const data = JSON.parse(request.responseText || '{}');
      if (request.status >= 200 && request.status < 300) {
        resolve({ url: data.secure_url, publicId: data.public_id });
      } else {
        reject(new Error(data.error?.message ?? 'No se pudo subir la foto a Cloudinary'));
      }
    };
    request.onerror = () => reject(new Error('Sin conexión con Cloudinary'));
    request.send(form);
  });
}

/** Borra una foto de Cloudinary (a través del servidor, que tiene la clave secreta). */
export async function deleteFromCloudinary(publicId: string, user: User) {
  const response = await fetch('/api/cloudinary', {
    method: 'DELETE',
    headers: await authHeaders(user),
    body: JSON.stringify({ publicId }),
  });
  if (!response.ok) throw await errorFrom(response);
}
