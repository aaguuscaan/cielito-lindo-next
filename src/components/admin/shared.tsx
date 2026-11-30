'use client';

import type { Booking } from '@/types';

const SHORT_MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Fecha de una reserva como texto corto: '5 dic 2026'. */
export const shortDate = (date: Date) =>
  `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;

export const stayDates = (booking: Booking) => ({
  start: booking.fechaIngreso.toDate(),
  end: booking.fechaSalida.toDate(),
});

export const nightsOf = (booking: Booking) =>
  Math.round((booking.fechaSalida.toMillis() - booking.fechaIngreso.toMillis()) / 86_400_000);

/** Estado como lo ve la administradora (los bloqueos se muestran aparte). */
export function StatusBadge({ booking }: { booking: Booking }) {
  if (booking.esBloqueo) return <span className="status status--bloqueo">Bloqueo</span>;
  return <span className={`status status--${booking.estado}`}>{booking.estado}</span>;
}

/** Mensaje de error genérico para las acciones del panel. */
export const ACTION_ERROR = 'No se pudo completar la acción. Revisá tu conexión e intentá de nuevo.';
