'use client';

import { FormEvent, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Trash2 } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import { blockDates, deleteBooking } from '@/lib/firestore';
import { countNights, dateFromKey, isValidDateKey, rangesOverlap, todayKey } from '@/lib/booking-rules';
import { showToast } from '@/components/ui/Toaster';
import { ACTION_ERROR, shortDate } from './shared';
import type { Booking } from '@/types';

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DAY_MS = 86_400_000;

const toKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

type NightState = 'pending' | 'confirmed' | 'block';

interface Props {
  bookings: Booking[];
  onChange: (bookings: Booking[]) => void;
}

export function CalendarPanel({ bookings, onChange }: Props) {
  const [view, setView] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  // Qué hay en cada noche: reserva pendiente, confirmada o bloqueo.
  const nights = useMemo(() => {
    const map = new Map<string, { state: NightState; who: string }>();
    for (const booking of bookings) {
      if (booking.estado === 'cancelada') continue;
      const state: NightState = booking.esBloqueo
        ? 'block'
        : booking.estado === 'confirmada'
          ? 'confirmed'
          : 'pending';
      const end = booking.fechaSalida.toMillis();
      for (let time = booking.fechaIngreso.toMillis(); time < end; time += DAY_MS) {
        map.set(toKey(new Date(time)), { state, who: booking.esBloqueo ? booking.notas : booking.userName });
      }
    }
    return map;
  }, [bookings]);

  const blocks = bookings
    .filter((booking) => booking.esBloqueo && toKey(booking.fechaSalida.toDate()) >= todayKey())
    .sort((a, b) => a.fechaIngreso.toMillis() - b.fechaIngreso.toMillis());

  const offset = view.getDay();
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: offset + daysInMonth }, (_, index) =>
    index < offset ? null : new Date(view.getFullYear(), view.getMonth(), index - offset + 1),
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!isValidDateKey(from) || !isValidDateKey(to) || countNights(from, to) < 1) {
      showToast('La fecha "hasta" tiene que ser posterior a "desde".', 'error');
      return;
    }
    if (to < todayKey()) {
      showToast('No tiene sentido bloquear fechas pasadas.', 'error');
      return;
    }
    const range = { start: dateFromKey(from), end: dateFromKey(to) };
    const clash = bookings.find(
      (booking) =>
        booking.estado !== 'cancelada' &&
        rangesOverlap(range, { start: booking.fechaIngreso.toDate(), end: booking.fechaSalida.toDate() }),
    );
    if (clash && !confirm('Ya hay reservas o bloqueos en esas fechas. ¿Bloquear igual?')) return;

    setSaving(true);
    try {
      const id = await blockDates(from, to, reason);
      const block: Booking = {
        id,
        userId: 'admin-block',
        userName: 'Bloqueado',
        userEmail: '',
        telefono: '',
        fechaIngreso: Timestamp.fromDate(range.start),
        fechaSalida: Timestamp.fromDate(range.end),
        cantidadPersonas: 0,
        precioTotal: 0,
        notas: reason.trim() || 'Bloqueo manual',
        estado: 'confirmada',
        esBloqueo: true,
      };
      onChange([block, ...bookings]);
      setFrom('');
      setTo('');
      setReason('');
      showToast('Fechas bloqueadas. Ya no se pueden reservar.', 'success');
    } catch {
      showToast(ACTION_ERROR, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function unblock(block: Booking) {
    if (!confirm('¿Liberar estas fechas?')) return;
    try {
      await deleteBooking(block.id);
      onChange(bookings.filter((item) => item.id !== block.id));
      showToast('Fechas liberadas.', 'success');
    } catch {
      showToast(ACTION_ERROR, 'error');
    }
  }

  return (
    <div className="admin-grid admin-grid--2">
      <section className="panel admin-cal">
        <div className="calendar__header">
          <button
            className="calendar__nav"
            onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
            aria-label="Mes anterior"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="calendar__title">
            {MONTHS[view.getMonth()]} {view.getFullYear()}
          </span>
          <button
            className="calendar__nav"
            onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
            aria-label="Mes siguiente"
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="calendar__weekdays" aria-hidden="true">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="calendar__grid">
          {cells.map((date, index) => {
            if (!date) return <span key={`empty-${index}`} />;
            const key = toKey(date);
            const night = nights.get(key);
            const className = night
              ? {
                  pending: 'cal-day--pending',
                  confirmed: 'cal-day--confirmed',
                  block: 'cal-day--blocked-admin',
                }[night.state]
              : '';
            return (
              <span
                key={key}
                className={`cal-day ${className} ${key === todayKey() ? 'cal-day--today' : ''}`}
                title={night ? night.who : 'Libre'}
              >
                {date.getDate()}
              </span>
            );
          })}
        </div>
        <ul className="legend">
          <li>
            <span className="legend__dot legend__dot--pending" /> Pendiente
          </li>
          <li>
            <span className="legend__dot legend__dot--confirmed" /> Confirmada
          </li>
          <li>
            <span className="legend__dot legend__dot--block" /> Bloqueada
          </li>
        </ul>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Bloquear fechas</h2>
        </div>
        <p className="panel__hint">
          Para mantenimiento, uso propio o reservas que llegaron por otro medio. Las noches bloqueadas se ven
          como ocupadas en el calendario de la página.
        </p>
        <form onSubmit={submit}>
          <div className="form-row">
            <label className="field">
              <span className="field__label">Desde (ingreso)</span>
              <input
                className="input"
                type="date"
                required
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field__label">Hasta (salida)</span>
              <input
                className="input"
                type="date"
                required
                min={from}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </div>
          <label className="field">
            <span className="field__label">Motivo (opcional)</span>
            <input
              className="input"
              maxLength={120}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Mantenimiento, reserva por teléfono…"
            />
          </label>
          <button className="btn btn--dark" disabled={saving}>
            <Lock size={15} aria-hidden="true" /> {saving ? 'Guardando…' : 'Bloquear fechas'}
          </button>
        </form>

        <h3 className="panel__title" style={{ margin: '2rem 0 0.4rem' }}>
          Bloqueos vigentes
        </h3>
        {blocks.length === 0 ? (
          <p className="panel__hint">No hay fechas bloqueadas.</p>
        ) : (
          <ul className="list">
            {blocks.map((block) => (
              <li className="list__item" key={block.id}>
                <div className="list__main">
                  <strong>
                    {shortDate(block.fechaIngreso.toDate())} → {shortDate(block.fechaSalida.toDate())}
                  </strong>
                  <span>{block.notas}</span>
                </div>
                <button
                  className="action action--delete"
                  aria-label="Liberar fechas"
                  title="Liberar"
                  onClick={() => unblock(block)}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
