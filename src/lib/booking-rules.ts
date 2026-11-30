// Reglas de negocio de las reservas.
// Este archivo no depende de Firebase ni del navegador: lo usa el servidor
// (src/app/api/bookings/route.ts) para validar y calcular el precio, y el
// formulario solo para mostrar una estimación antes de reservar.

/** Precio por noche según la cantidad de personas: { 1: 100000, 2: 100000, ... }. */
export type PriceTable = Record<number, number>;

/**
 * Precios por defecto (en pesos). Los precios reales los edita la administradora
 * desde el panel y se guardan en cabins/cielito-lindo → preciosPorPersonas.
 * Estos solo se usan si ese campo todavía no existe o le falta algún valor.
 */
export const DEFAULT_PRICES: PriceTable = {
  1: 100000,
  2: 100000,
  3: 150000,
  4: 200000,
  5: 250000,
  6: 300000,
};

export const MIN_GUESTS = 1;
export const MAX_GUESTS = 6;
export const MAX_NIGHTS = 30;
export const GUEST_COUNTS = Array.from(
  { length: MAX_GUESTS - MIN_GUESTS + 1 },
  (_, index) => index + MIN_GUESTS,
);

const DAY_MS = 86_400_000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Convierte 'YYYY-MM-DD' a un Date a las 12:00 de Argentina (UTC-3), igual que el sitio original. */
export function dateFromKey(key: string): Date {
  return new Date(`${key}T12:00:00-03:00`);
}

/** Fecha de hoy en Argentina como 'YYYY-MM-DD'. */
export function todayKey(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Cordoba' }).format(now);
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const date = dateFromKey(value);
  return !Number.isNaN(date.getTime()) && todayKey(date) === value;
}

export function countNights(checkIn: string, checkOut: string): number {
  return Math.round((dateFromKey(checkOut).getTime() - dateFromKey(checkIn).getTime()) / DAY_MS);
}

/**
 * Arma la tabla de precios a partir de lo guardado en Firestore.
 * Firestore guarda las claves como texto ("1", "2"...); cualquier valor que falte
 * o no sea un número positivo se reemplaza por el precio por defecto.
 */
export function resolvePrices(stored: unknown): PriceTable {
  const source = typeof stored === 'object' && stored !== null ? (stored as Record<string, unknown>) : {};
  const prices: PriceTable = {};
  for (const guests of GUEST_COUNTS) {
    const value = source[String(guests)];
    prices[guests] =
      typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : DEFAULT_PRICES[guests];
  }
  return prices;
}

/** El precio más barato de la tabla, para el cartel "desde $... / noche". */
export const lowestPrice = (prices: PriceTable) => Math.min(...Object.values(prices));

export function calculateTotal(
  checkIn: string,
  checkOut: string,
  guests: number,
  prices: PriceTable = DEFAULT_PRICES,
): number {
  const nights = countNights(checkIn, checkOut);
  const pricePerNight = prices[guests];
  if (nights <= 0 || !pricePerNight) return 0;
  return nights * pricePerNight;
}

/**
 * Dos estadías se superponen si una empieza antes de que termine la otra.
 * El día de salida queda libre: alguien puede entrar el mismo día que otro se va.
 */
export function rangesOverlap(a: { start: Date; end: Date }, b: { start: Date; end: Date }): boolean {
  return a.start < b.end && b.start < a.end;
}

export interface BookingRequest {
  fechaIngreso: string;
  fechaSalida: string;
  cantidadPersonas: number;
  telefono: string;
  notas: string;
}

/** Valida los datos que manda el formulario. Devuelve un mensaje de error o null si está todo bien. */
export function validateBookingRequest(body: unknown, today = todayKey()): string | null {
  if (typeof body !== 'object' || body === null) return 'Datos inválidos.';
  const data = body as Partial<Record<keyof BookingRequest, unknown>>;

  if (!isValidDateKey(data.fechaIngreso) || !isValidDateKey(data.fechaSalida)) {
    return 'Las fechas no son válidas.';
  }
  if (data.fechaIngreso < today) return 'No se puede reservar una fecha pasada.';

  const nights = countNights(data.fechaIngreso, data.fechaSalida);
  if (nights < 1) return 'La salida tiene que ser posterior al ingreso.';
  if (nights > MAX_NIGHTS) return `La estadía máxima es de ${MAX_NIGHTS} noches.`;

  const guests = data.cantidadPersonas;
  if (typeof guests !== 'number' || !Number.isInteger(guests) || guests < MIN_GUESTS || guests > MAX_GUESTS) {
    return `La cantidad de personas tiene que estar entre ${MIN_GUESTS} y ${MAX_GUESTS}.`;
  }
  if (typeof data.telefono !== 'string' || data.telefono.trim().length < 6 || data.telefono.length > 30) {
    return 'Ingresá un teléfono de contacto válido.';
  }
  if (data.notas !== undefined && (typeof data.notas !== 'string' || data.notas.length > 500)) {
    return 'Las notas no pueden superar los 500 caracteres.';
  }
  return null;
}
