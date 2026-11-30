'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getBlockedDates, getCabin } from '@/lib/firestore';
import {
  DEFAULT_PRICES,
  GUEST_COUNTS,
  calculateTotal,
  countNights,
  lowestPrice,
  resolvePrices,
} from '@/lib/booking-rules';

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

const money = (value: number) => `$${value.toLocaleString('es-AR')}`;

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

export function Booking() {
  const { user } = useAuth();
  const todayKey = toKey(new Date());

  const [view, setView] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [blocked, setBlocked] = useState<string[]>([]);
  const [prices, setPrices] = useState(DEFAULT_PRICES);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [guests, setGuests] = useState(2);
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [notice, setNotice] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    getBlockedDates()
      .then(setBlocked)
      .catch(() => setBlocked([]));
    // Precios que configura la administradora desde el panel.
    getCabin()
      .then((cabin) => setPrices(resolvePrices(cabin.preciosPorPersonas)))
      .catch(() => {});
  }, []);

  const days = useMemo(() => monthGrid(view), [view]);
  const nights = start && end ? countNights(start, end) : 0;
  // Solo es una estimación para mostrar: el precio real lo calcula el servidor.
  const estimatedTotal = start && end ? calculateTotal(start, end, guests, prices) : 0;

  function changeMonth(delta: number) {
    setView(new Date(view.getFullYear(), view.getMonth() + delta, 1));
  }

  function selectDay(key: string) {
    if (blocked.includes(key) || key < todayKey) return;

    // Primer clic (o empezar de nuevo): elige el ingreso.
    if (!start || end || key <= start) {
      setStart(key);
      setEnd('');
      return;
    }
    // Segundo clic: elige la salida, si no hay noches ocupadas en el medio.
    if (nightsBetween(start, key).some((day) => blocked.includes(day))) {
      setStart(key);
      setEnd('');
      setNotice('Hay fechas bloqueadas en ese rango.');
      return;
    }
    setEnd(key);
    setNotice('');
  }

  async function reserve() {
    if (!user) {
      dispatchEvent(new Event('open-login'));
      return;
    }
    if (!start || !end || !phone) {
      setNotice('Seleccioná fechas e ingresá tu teléfono de contacto.');
      return;
    }

    setSending(true);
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
      const result = await response.json();
      if (!response.ok) {
        setNotice(result.error ?? 'No se pudo crear la reserva. Intentá nuevamente.');
        return;
      }
      setNotice(`¡Reserva solicitada con éxito! Total: ${money(result.precioTotal)}`);
      setStart('');
      setEnd('');
      setPhone('');
      setNotes('');
    } catch {
      setNotice('No se pudo crear la reserva. Intentá nuevamente.');
    } finally {
      setSending(false);
      // Se recargan las fechas ocupadas: puede haber reservado otra persona mientras tanto.
      getBlockedDates()
        .then(setBlocked)
        .catch(() => {});
    }
  }

  function dayClassName(key: string): string {
    const classes = ['cal-day'];
    if (key < todayKey) classes.push('cal-day--past');
    if (blocked.includes(key)) classes.push('cal-day--blocked');
    if (key === start) classes.push('cal-day--start');
    if (key === end) classes.push('cal-day--end');
    if (start && end && key > start && key < end) classes.push('cal-day--in-range');
    return classes.join(' ');
  }

  return (
    <section className="booking-section" id="disponibilidad">
      <div className="section-inner">
        <div className="fade-up">
          <span className="section-label">Disponibilidad</span>
          <h2 className="section-title">
            Elegí tus <em>fechas</em>
          </h2>
          <p className="section-subtitle">
            Seleccioná el día de llegada y salida. Los días marcados ya están reservados.
          </p>
        </div>

        <div className="booking-layout">
          {/* Calendario */}
          <div className="fade-up fade-up-delay-1">
            <div className="calendar">
              <div className="calendar__header">
                <button className="cal-nav" onClick={() => changeMonth(-1)} aria-label="Mes anterior">
                  ←
                </button>
                <span className="calendar__title">
                  {MONTHS[view.getMonth()]} {view.getFullYear()}
                </span>
                <button className="cal-nav" onClick={() => changeMonth(1)} aria-label="Mes siguiente">
                  →
                </button>
              </div>

              <div className="calendar__days-header">
                {WEEKDAYS.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>

              <div className="calendar__grid">
                {days.map((date, index) => {
                  if (!date) return <span className="cal-day cal-day--empty" key={`empty-${index}`} />;
                  const key = toKey(date);
                  return (
                    <button
                      key={key}
                      className={dayClassName(key)}
                      disabled={key < todayKey || blocked.includes(key)}
                      onClick={() => selectDay(key)}
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cal-legend">
              <span>
                <span className="legend-dot legend-dot--blocked" /> No disponible
              </span>
              <span>
                <span className="legend-dot legend-dot--available" /> Check-in / Check-out
              </span>
              <span>
                <span className="legend-dot legend-dot--selected" /> Rango seleccionado
              </span>
            </div>
          </div>

          {/* Formulario de reserva */}
          <div className="fade-up fade-up-delay-2">
            <div className="booking-card">
              <div className="booking-card__title">Reservar cabaña</div>
              <div className="booking-card__price">
                desde <strong>{money(lowestPrice(prices))}</strong> / noche
              </div>

              <div className="booking-dates-display">
                <div className={`booking-date-box ${start ? 'filled' : ''}`}>
                  <span className="booking-date-box__label">Check-in</span>
                  <span className="booking-date-box__value">{start ? formatKey(start) : 'Seleccioná'}</span>
                </div>
                <div className={`booking-date-box ${end ? 'filled' : ''}`}>
                  <span className="booking-date-box__label">Check-out</span>
                  <span className="booking-date-box__value">{end ? formatKey(end) : 'Seleccioná'}</span>
                </div>
              </div>

              <div className={`booking-summary ${end ? 'visible' : ''}`}>
                <div className="booking-summary-row">
                  <span>
                    {nights} {nights === 1 ? 'noche' : 'noches'} × {money(prices[guests])}
                  </span>
                  <span>{money(estimatedTotal)}</span>
                </div>
                <div className="booking-summary-row total">
                  <span>Total estimado</span>
                  <span>{money(estimatedTotal)}</span>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">
                  Cantidad de personas
                  <select
                    className="form-input"
                    value={guests}
                    onChange={(event) => setGuests(Number(event.target.value))}
                  >
                    {GUEST_COUNTS.map((value) => (
                      <option key={value} value={value}>
                        {value} {value === 1 ? 'persona' : 'personas'}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-field">
                <label className="form-label">
                  Teléfono de contacto
                  <input
                    className="form-input"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="+54 9 351 000 0000"
                  />
                </label>
              </div>

              <div className="form-field">
                <label className="form-label">
                  Notas (opcional)
                  <textarea
                    className="form-input"
                    rows={3}
                    maxLength={500}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Llegada estimada, necesidades especiales..."
                  />
                </label>
              </div>

              <button className="btn-book" onClick={reserve} disabled={sending}>
                {sending ? 'Enviando...' : 'Confirmar reserva'}
              </button>
              {notice && <p>{notice}</p>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
