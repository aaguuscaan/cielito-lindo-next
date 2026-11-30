import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-auth';
import { CLOUDINARY_FOLDER, cloudinaryConfig, signParams } from '@/lib/cloudinary-server';

export const dynamic = 'force-dynamic';

const notConfigured = () =>
  NextResponse.json(
    { error: 'Cloudinary no está configurado (faltan las variables CLOUDINARY_*, ver README).' },
    { status: 503 },
  );

/**
 * POST /api/cloudinary
 * Devuelve una firma para que el panel suba una foto directo a Cloudinary.
 * Solo para administradores.
 */
export async function POST(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;

  const config = cloudinaryConfig();
  if (!config) return notConfigured();

  const params = { folder: CLOUDINARY_FOLDER, timestamp: Math.floor(Date.now() / 1000) };
  return NextResponse.json({
    ...params,
    signature: signParams(params, config.apiSecret),
    apiKey: config.apiKey,
    cloudName: config.cloudName,
  });
}

/**
 * DELETE /api/cloudinary  { publicId }
 * Borra una foto de Cloudinary. Solo administradores, y solo fotos de la carpeta de la cabaña.
 */
export async function DELETE(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;

  const config = cloudinaryConfig();
  if (!config) return notConfigured();

  const body = await request.json().catch(() => null);
  const publicId = typeof body?.publicId === 'string' ? body.publicId : '';
  if (!publicId.startsWith(`${CLOUDINARY_FOLDER}/`)) {
    return NextResponse.json({ error: 'Foto inválida.' }, { status: 400 });
  }

  const params = { public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
  const form = new URLSearchParams({
    public_id: publicId,
    timestamp: String(params.timestamp),
    api_key: config.apiKey,
    signature: signParams(params, config.apiSecret),
  });
  const response = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`, {
    method: 'POST',
    body: form,
  });
  const result = await response.json().catch(() => ({}));
  // "not found" también está bien: la foto ya no existe.
  if (!response.ok || (result.result !== 'ok' && result.result !== 'not found')) {
    console.error('Error al borrar en Cloudinary', result);
    return NextResponse.json({ error: 'No se pudo borrar la foto en Cloudinary.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
