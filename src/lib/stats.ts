// Cálculos del dashboard del panel. Funciones puras (sin Firebase) para poder probarlas.

const DAY_MS = 86_400_000;

export interface StayLike {
  start: Date;
  end: Date;
  estado: 'pendiente' | 'confirmada' | 'cancelada';
  precioTotal: number;
  esBloqueo?: boolean;
}

export interface MonthPoint {
  /** 'YYYY-MM' */
  key: string;
  /** 'dic' */
  label: string;
  value: number;
  current: boolean;
}

const SHORT_MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

/** Reservas de huéspedes que siguen en pie (sin canceladas ni bloqueos del admin). */
export const activeGuestStays = <T extends StayLike>(stays: T[]) =>
  stays.filter((stay) => !stay.esBloqueo && stay.estado !== 'cancelada');

/**
 * Serie mensual alrededor de hoy (`before` meses atrás hasta `after` meses adelante).
 * Cada reserva se cuenta en el mes en que empieza.
 */
export function monthlySeries(
  stays: StayLike[],
  measure: (stay: StayLike) => number,
  today = new Date(),
  before = 5,
  after = 2,
): MonthPoint[] {
  const totals = new Map<string, number>();
  for (const stay of stays) {
    const key = monthKey(stay.start);
    totals.set(key, (totals.get(key) ?? 0) + measure(stay));
  }
  const points: MonthPoint[] = [];
  for (let offset = -before; offset <= after; offset++) {
    const date = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    const key = monthKey(date);
    points.push({
      key,
      label: SHORT_MONTHS[date.getMonth()],
      value: totals.get(key) ?? 0,
      current: offset === 0,
    });
  }
  return points;
}

/** Porcentaje de noches ocupadas en el mes de `today` (reservas activas y bloqueos). */
export function monthOccupancy(stays: StayLike[], today = new Date()): number {
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).getTime();
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1).getTime();
  const daysInMonth = Math.round((monthEnd - monthStart) / DAY_MS);
  const nights = new Set<number>();
  for (const stay of stays) {
    if (stay.estado === 'cancelada') continue;
    for (let time = stay.start.getTime(); time < stay.end.getTime(); time += DAY_MS) {
      if (time >= monthStart && time < monthEnd) nights.add(Math.floor((time - monthStart) / DAY_MS));
    }
  }
  return Math.round((nights.size / daysInMonth) * 100);
}

/**
 * Teléfono cargado por el huésped → número para wa.me.
 * Si no trae código de país, se asume Argentina (54 + 9 para celulares).
 */
export function phoneToWhatsApp(phone: string): string | null {
  let digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return null;
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('54')) return digits;
  if (digits.startsWith('0')) digits = digits.slice(1);
  return `549${digits}`;
}
