'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { CircleCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import type { User } from 'firebase/auth';
import { useAuth } from '@/hooks/useAuth';
import { useCabin } from '@/hooks/useCabin';
import { getBlockedDates, getMyBookings } from '@/lib/firestore';
import {
  DEFAULT_PRICES,
  GUEST_COUNTS,
  MAX_NIGHTS,
  calculateTotal,
  countNights,
  lowestPrice,
  resolvePrices,
} from '@/lib/booking-rules';
import { money, whatsappLink } from '@/lib/site';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { openLogin } from '@/components/LoginModal';
import type { Booking as BookingType } from '@/types';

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
const SHORT_MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DAY_MS = 86_400_000;

/** Fecha local → 'YYYY-MM-DD'. */
function toKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** 'YYYY-MM-DD' → '5 dic 2026'. */
function formatKey(key: string): string {
  const [year, month, day] = key.split('-');
  return `${Number(day)} ${SHORT_MONTHS[Number(month) - 1]} ${year}`;
}

/** Noches intermedias entre el ingreso y la salida (sin incluir ninguno de los dos). */
function nightsBetween(start: string, end: string): string[] {
  const first = new Date(`${start}T12:00:00`).getTime();
  return Array.from({ length: countNights(start, end) - 1 }, (_, index) =>
    toKey(new Date(first + (index + 1) * DAY_MS)),
  );
}

/** Días del mes para la grilla del calendario (null = casillero vacío antes del día 1). */
function monthGrid(view: Date): (Date | null)[] {
  const offset = new Date(view.getFullYear(), view.getMonth(), 1).getDay();
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  return Array.from({ length: offset + daysInMonth }, (_, index) =>
    index < offset ? null : new Date(view.getFullYear(), view.getMonth(), index - offset + 1),
  );
}

// "Hoy" se calcula solo en el navegador: la página se genera en el servidor al publicarla
// (en horario UTC), y si se usara esa fecha el calendario no coincidiría con el del visitante.
const noSubscribe = () => () => {};
const useTodayKey = () =>
  useSyncExternalStore(
    noSubscribe,
    () => toKey(new Date()),
    () => '',
  );

interface Notice {
  type: 'error' | 'info';
  text: string;
}

interface Confirmation {
  start: string;
  end: string;
  guests: number;
  total: number;
}

export function Booking() {
  const { user } = useAuth();
  const cabin = useCabin();
  const prices = useMemo(() => (cabin ? resolvePrices(cabin.preciosPorPersonas) : DEFAULT_PRICES), [cabin]);
  const todayKey = useTodayKey();
  // Mes que se muestra, contado desde el mes actual (0 = este mes).
  const [monthOffset, setMonthOffset] = useState(0);
  const view = useMemo(() => {
    const today = todayKey ? new Date(`${todayKey}T12:00:00`) : new Date(0);
    return new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  }, [todayKey, monthOffset]);
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [guests, setGuests] = useState(2);
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [sending, setSending] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [myBookingsVersion, setMyBookingsVersion] = useState(0);

  const loadBlocked = useCallback(() => {
    getBlockedDates()
      .then((dates) => setBlocked(new Set(dates)))
      .catch(() =>
        setNotice({ type: 'error', text: 'No se pudo cargar la disponibilidad. Recargá la página.' }),
      );
  }, []);

  useEffect(loadBlocked, [loadBlocked]);

  const days = useMemo(() => monthGrid(view), [view]);
  const nights = start && end ? countNights(start, end) : 0;
  // Solo es una estimación para mostrar: el precio real lo calcula el servidor.
  const estimatedTotal = start && end ? calculateTotal(start, end, guests, prices) : 0;

  function selectDay(key: string) {
    setNotice(null);
    // Primer clic (o empezar de nuevo): elige el ingreso.
    if (!start || end || key <= start) {
      setStart(key);
      setEnd('');
      return;
    }
    if (countNights(start, key) > MAX_NIGHTS) {
      setNotice({ type: 'info', text: `La estadía máxima es de ${MAX_NIGHTS} noches.` });
      return;
    }
    // Segundo clic: elige la salida, si no hay noches ocupadas en el medio.
    if (nightsBetween(start, key).some((day) => blocked.has(day))) {
      setStart(key);
      setEnd('');
      setNotice({ type: 'info', text: 'Hay noches ocupadas en ese rango. Elegí otra fecha de ingreso.' });
      return;
    }
    setEnd(key);
  }

  async function reserve() {
    if (!user) {
      openLogin();
      return;
    }
    if (!start || !end) {
      setNotice({ type: 'error', text: 'Elegí en el calendario la fecha de ingreso y la de salida.' });
      return;
    }
    if (phone.trim().length < 6) {
      setNotice({ type: 'error', text: 'Ingresá un teléfono de contacto para coordinar la estadía.' });
      return;
    }

    setSending(true);
    setNotice(null);
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await user.getIdToken()}`,
        },
        body: JSON.stringify({
          fechaIngreso: start,
          fechaSalida: end,
          cantidadPersonas: guests,
          telefono: phone,
          notas: notes,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setNotice({
          type: 'error',
          text: result.error ?? 'No se pudo crear la reserva. Intentá nuevamente.',
        });
        return;
      }
      setConfirmation({ start, end, guests, total: result.precioTotal });
      setStart('');
      setEnd('');
      setNotes('');
      setMyBookingsVersion((value) => value + 1);
    } catch {
      setNotice({ type: 'error', text: 'No hay conexión. Revisá tu internet e intentá nuevamente.' });
    } finally {
      setSending(false);
      // Se recargan las fechas ocupadas: puede haber reservado otra persona mientras tanto.
      loadBlocked();
    }
  }

  function dayState(key: string) {
    const past = key < todayKey;
    const isBlocked = blocked.has(key);
    const classes = ['cal-day'];
    if (past) classes.push('cal-day--past');
    if (isBlocked) classes.push('cal-day--blocked');
    if (key === todayKey) classes.push('cal-day--today');
    if (key === start) classes.push('cal-day--start');
    if (key === end) classes.push('cal-day--end');
    if (start && end && key > start && key < end) classes.push('cal-day--in-range');
    // La salida puede caer en un día ocupado (alguien entra ese día), pero no el ingreso.
    const canBeCheckout = !!start && !end && key > start && !past;
    const disabled = past || (isBlocked && !canBeCheckout);
    const label = `${formatKey(key)}${isBlocked ? ', ocupado' : past ? ', no disponible' : ', disponible'}`;
    return { className: classes.join(' '), disabled, label };
  }

  // Mensaje de WhatsApp ya escrito con los datos de la reserva (paso final del userflow).
  const whatsappMessage = confirmation
    ? `¡Hola! Acabo de solicitar una reserva en Cielito Lindo desde la página:\n` +
      `• Ingreso: ${formatKey(confirmation.start)}\n• Salida: ${formatKey(confirmation.end)}\n` +
      `• Personas: ${confirmation.guests}\n• Total: ${money(confirmation.total)}\n` +
      `Quería coordinar el pago y la confirmación.`
    : '';

  return (
    <section className="section section--alt" id="disponibilidad">
      <div className="container">
        <div className="section-head reveal">
          <span className="eyebrow">Disponibilidad</span>
          <h2 className="title">
            Elegí tus <em>fechas</em>
          </h2>
          <p className="lead">
            Tocá el día de llegada y el de salida. Los días marcados ya están reservados.
          </p>
        </div>

        <div className="booking">
          {/* Calendario */}
          <div className="reveal">
            <div className="card">
              <div className="calendar__header">
                <button
                  className="calendar__nav"
                  onClick={() => setMonthOffset((value) => value - 1)}
                  disabled={monthOffset === 0}
                  aria-label="Mes anterior"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="calendar__title" aria-live="polite">
                  {todayKey ? `${MONTHS[view.getMonth()]} ${view.getFullYear()}` : 'Calendario'}
                </span>
                <button
                  className="calendar__nav"
                  onClick={() => setMonthOffset((value) => value + 1)}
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
                {(todayKey ? days : []).map((date, index) => {
                  if (!date) return <span className="cal-day" key={`empty-${index}`} />;
                  const key = toKey(date);
                  const state = dayState(key);
                  return (
                    <button
                      key={key}
                      className={state.className}
                      disabled={state.disabled}
                      onClick={() => selectDay(key)}
                      aria-label={state.label}
                      aria-pressed={key === start || key === end}
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            <ul className="legend">
              <li>
                <span className="legend__dot legend__dot--available" /> Disponible
              </li>
              <li>
                <span className="legend__dot legend__dot--unavailable" /> No disponible
              </li>
              <li>
                <span className="legend__dot legend__dot--selected" /> Tu selección
              </li>
            </ul>
          </div>

          {/* Formulario de reserva */}
          <div className="reveal">
            <div className="card">
              {confirmation ? (
                <div className="booking-done">
                  <CircleCheck size={48} strokeWidth={1.4} aria-hidden="true" />
                  <h3>¡Solicitud enviada!</h3>
                  <p>
                    Tu reserva del {formatKey(confirmation.start)} al {formatKey(confirmation.end)} quedó{' '}
                    <strong>pendiente de confirmación</strong>. Total: {money(confirmation.total)}. Escribinos
                    por WhatsApp para coordinar el pago.
                  </p>
                  <a
                    className="btn btn--whatsapp btn--block"
                    href={whatsappLink(whatsappMessage)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <WhatsAppIcon size={18} /> Enviar por WhatsApp
                  </a>
                  <button className="btn btn--dark btn--block" onClick={() => setConfirmation(null)}>
                    Hacer otra reserva
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="booking-card__title">Reservar cabaña</h3>
                  <p className="booking-card__price">
                    desde <strong>{money(lowestPrice(prices))}</strong> / noche
                  </p>

                  <div className="date-boxes">
                    <div className={`date-box ${start ? 'date-box--filled' : ''}`}>
                      <small>Check-in</small>
                      <span>{start ? formatKey(start) : 'Seleccioná'}</span>
                    </div>
                    <div className={`date-box ${end ? 'date-box--filled' : ''}`}>
                      <small>Check-out</small>
                      <span>{end ? formatKey(end) : 'Seleccioná'}</span>
                    </div>
                  </div>

                  {nights > 0 && (
                    <div className="summary">
                      <div className="summary__row">
                        <span>
                          {nights} {nights === 1 ? 'noche' : 'noches'} × {money(prices[guests])}
                        </span>
                        <span>{money(estimatedTotal)}</span>
                      </div>
                      <div className="summary__row summary__row--total">
                        <span>Total estimado</span>
                        <span>{money(estimatedTotal)}</span>
                      </div>
                      <small>El precio final lo confirma el sistema al enviar la solicitud.</small>
                    </div>
                  )}

                  <label className="field">
                    <span className="field__label">Cantidad de personas</span>
                    <select
                      className="input"
                      value={guests}
                      onChange={(event) => setGuests(Number(event.target.value))}
                    >
                      {GUEST_COUNTS.map((value) => (
                        <option key={value} value={value}>
                          {value} {value === 1 ? 'persona' : 'personas'} · {money(prices[value])} / noche
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span className="field__label">Teléfono de contacto</span>
                    <input
                      className="input"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={30}
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="+54 9 351 000 0000"
                    />
                  </label>

                  <label className="field">
                    <span className="field__label">Notas (opcional)</span>
                    <textarea
                      className="input"
                      rows={3}
                      maxLength={500}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Llegada estimada, necesidades especiales..."
                    />
                  </label>

                  <button className="btn btn--dark btn--block" onClick={reserve} disabled={sending}>
                    {sending ? 'Enviando…' : user ? 'Confirmar reserva' : 'Ingresá para reservar'}
                  </button>
                  {notice && (
                    <p className={`form-message form-message--${notice.type}`} role="alert">
                      {notice.text}
                    </p>
                  )}
                </>
              )}
            </div>

            {user && <MyBookings user={user} version={myBookingsVersion} />}
          </div>
        </div>
      </div>
    </section>
  );
}

const fmtDate = (booking: BookingType, field: 'fechaIngreso' | 'fechaSalida') =>
  booking[field].toDate().toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });

/** Reservas del huésped logueado, con su estado (pendiente / confirmada / cancelada). */
function MyBookings({ user, version }: { user: User; version: number }) {
  const [bookings, setBookings] = useState<BookingType[]>([]);

  useEffect(() => {
    let active = true;
    getMyBookings(user.uid)
      .then((list) => active && setBookings(list))
      .catch(() => active && setBookings([]));
    return () => {
      active = false;
    };
  }, [user.uid, version]);

  if (bookings.length === 0) return null;
  return (
    <div className="my-bookings">
      <h3>Mis reservas</h3>
      <ul>
        {bookings.map((booking) => (
          <li className="my-booking" key={booking.id}>
            <span>
              {fmtDate(booking, 'fechaIngreso')} → {fmtDate(booking, 'fechaSalida')} ·{' '}
              {booking.cantidadPersonas} pers. · {money(booking.precioTotal)}
            </span>
            <span className={`status status--${booking.estado}`}>{booking.estado}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
