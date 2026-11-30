// La firma tiene que coincidir con el ejemplo de la documentación de Cloudinary.
// Correr con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signParams } from '../src/lib/cloudinary-sign.ts';

test('firma los parámetros ordenados alfabéticamente', () => {
  // Ejemplo de https://cloudinary.com/documentation/authentication_signatures
  const signature = signParams(
    { timestamp: 1315060510, public_id: 'sample_image', eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop' },
    'abcd',
  );
  assert.equal(signature, 'bfd09f95f331f558cbd1320e67aa8d488770583e');
});
