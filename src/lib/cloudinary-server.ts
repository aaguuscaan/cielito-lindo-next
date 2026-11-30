import 'server-only';

export { signParams } from './cloudinary-sign';

// Cloudinary guarda las fotos de la galería (plan gratis, sin tarjeta).
// La clave secreta vive solo en el servidor: el navegador recibe una firma
// que Cloudinary acepta durante una hora, solo para la carpeta de la cabaña.

export const CLOUDINARY_FOLDER = 'cielito-lindo';

export function cloudinaryConfig() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}
