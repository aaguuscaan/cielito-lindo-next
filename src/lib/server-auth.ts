import 'server-only';

import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from './firebase-admin';
import { isAdminRecord } from './roles';

/**
 * Verifica que el pedido venga de un administrador (token de Firebase Auth + rol en Firestore).
 * Devuelve el uid, o una respuesta de error lista para devolver.
 */
export async function requireAdmin(request: Request): Promise<{ uid: string } | NextResponse> {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '');
  if (!token) return NextResponse.json({ error: 'Tenés que iniciar sesión.' }, { status: 401 });

  let uid: string;
  try {
    uid = (await adminAuth().verifyIdToken(token)).uid;
  } catch {
    return NextResponse.json({ error: 'Tu sesión expiró. Volvé a ingresar.' }, { status: 401 });
  }

  const snapshot = await adminDb().collection('users').doc(uid).get();
  if (!isAdminRecord(snapshot.data())) {
    return NextResponse.json({ error: 'Solo un administrador puede hacer esto.' }, { status: 403 });
  }
  return { uid };
}
