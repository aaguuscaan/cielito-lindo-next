import { createHash } from 'node:crypto';

/**
 * Firma de Cloudinary: parámetros ordenados alfabéticamente (clave=valor unidos con &)
 * + secreto, en SHA-1. https://cloudinary.com/documentation/authentication_signatures
 * Solo se usa en el servidor (necesita la clave secreta).
 */
export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1')
    .update(toSign + apiSecret)
    .digest('hex');
}
