import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import {
  calculateTotal,
  dateFromKey,
  rangesOverlap,
  resolvePrices,
  validateBookingRequest,
  type BookingRequest,
} from '@/lib/booking-rules';

// Siempre se ejecuta en el momento (nunca se cachea): las reservas cambian.
export const dynamic = 'force-dynamic';

const CABIN_ID = 'cielito-lindo';
const ACTIVE_STATES = ['pendiente', 'confirmada'];

class OverlapError extends Error {}

/** Fecha guardada en Firestore (Timestamp) → Date. Devuelve null si el dato está mal cargado. */
function toDate(value: unknown): Date | null {
  return value instanceof Timestamp ? value.toDate() : null;
}

/** Convierte una fecha a 'YYYY-MM-DD' en horario de Argentina. */
const toArgentinaKey = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Cordoba' }).format(date);

/**
 * GET /api/bookings
 * Devuelve solo las noches ocupadas (['2026-12-05', ...]) para pintar el calendario,
 * sin exponer datos personales de los huéspedes.
 */
export async function GET() {
  try {
    const snapshot = await adminDb().collection('bookings').where('estado', 'in', ACTIVE_STATES).get();

    const nights = new Set<string>();
    for (const doc of snapshot.docs) {
      const start = toDate(doc.data().fechaIngreso);
      const end = toDate(doc.data().fechaSalida);
      if (!start || !end) continue;
      // Se marca cada noche desde el ingreso hasta el día anterior a la salida.
      for (let time = start.getTime(); time < end.getTime(); time += 86_400_000) {
        nights.add(toArgentinaKey(new Date(time)));
      }
    }
    return NextResponse.json({ fechasOcupadas: [...nights].sort() });
  } catch (error) {
    console.error('Error al leer las fechas ocupadas', error);
    return NextResponse.json({ error: 'No se pudieron cargar las fechas.' }, { status: 500 });
  }
}

/**
 * POST /api/bookings
 * Crea una reserva. Todo lo importante se decide acá, en el servidor:
 *  1. Verifica quién es el usuario (token de Firebase Auth).
 *  2. Valida las fechas, la cantidad de personas y el teléfono.
 *  3. Calcula el precio con la tabla guardada en Firestore (el navegador no puede mandarlo).
 *  4. Dentro de una transacción, comprueba que no se superponga con otra reserva.
 */
export async function POST(request: Request) {
  // 1. Autenticación
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '');
  if (!token) {
    return NextResponse.json({ error: 'Tenés que iniciar sesión para reservar.' }, { status: 401 });
  }

  let user;
  try {
    user = await adminAuth().verifyIdToken(token);
  } catch {
    return NextResponse.json({ error: 'Tu sesión expiró. Volvé a ingresar.' }, { status: 401 });
  }

  // 2. Validación
  const body = await request.json().catch(() => null);
  const validationError = validateBookingRequest(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }
  const data = body as BookingRequest;
  const start = dateFromKey(data.fechaIngreso);
  const end = dateFromKey(data.fechaSalida);

  // 3 y 4. Transacción: precio + chequeo de superposición + creación
  const db = adminDb();
  const cabinRef = db.collection('cabins').doc(CABIN_ID);
  const bookingRef = db.collection('bookings').doc();
  let precioTotal = 0;

  try {
    await db.runTransaction(async (transaction) => {
      // Todas las reservas leen y escriben el documento de la cabaña. Así, si dos
      // personas reservan al mismo tiempo, Firestore hace reintentar a una de las
      // dos y en el reintento ya ve la reserva de la otra.
      const cabin = await transaction.get(cabinRef);

      // Precio calculado en el servidor con la tabla que edita la administradora en el panel.
      const prices = resolvePrices(cabin.data()?.preciosPorPersonas);
      precioTotal = calculateTotal(data.fechaIngreso, data.fechaSalida, data.cantidadPersonas, prices);

      // Reservas que terminan después de nuestro ingreso (las demás no pueden chocar).
      const candidates = await transaction.get(
        db.collection('bookings').where('fechaSalida', '>', Timestamp.fromDate(start)),
      );
      const overlaps = candidates.docs.some((doc) => {
        const booking = doc.data();
        const otherStart = toDate(booking.fechaIngreso);
        const otherEnd = toDate(booking.fechaSalida);
        return (
          ACTIVE_STATES.includes(booking.estado) &&
          !!otherStart &&
          !!otherEnd &&
          rangesOverlap({ start, end }, { start: otherStart, end: otherEnd })
        );
      });
      if (overlaps) throw new OverlapError();

      transaction.create(bookingRef, {
        userId: user.uid,
        userName: user.name ?? user.email?.split('@')[0] ?? '',
        userEmail: user.email ?? '',
        telefono: data.telefono.trim(),
        fechaIngreso: Timestamp.fromDate(start),
        fechaSalida: Timestamp.fromDate(end),
        cantidadPersonas: data.cantidadPersonas,
        precioTotal,
        notas: (data.notas ?? '').trim(),
        estado: 'pendiente',
        creadoEn: FieldValue.serverTimestamp(),
        cabinId: CABIN_ID,
      });
      transaction.set(cabinRef, { ultimaReserva: FieldValue.serverTimestamp() }, { merge: true });
    });
  } catch (error) {
    if (error instanceof OverlapError) {
      return NextResponse.json({ error: 'Esas fechas ya están reservadas. Elegí otras.' }, { status: 409 });
    }
    console.error('Error al crear la reserva', error);
    return NextResponse.json({ error: 'No se pudo crear la reserva.' }, { status: 500 });
  }

  return NextResponse.json({ id: bookingRef.id, precioTotal }, { status: 201 });
}
