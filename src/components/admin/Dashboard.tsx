'use client';

import { CalendarCheck, Clock, Percent, Star, Users, Wallet, type LucideIcon } from 'lucide-react';
import { activeGuestStays, monthOccupancy, monthlySeries, type MonthPoint } from '@/lib/stats';
import { money } from '@/lib/site';
import { StatusBadge, nightsOf, shortDate, stayDates } from './shared';
import type { Booking, Review } from '@/types';

interface Props {
  bookings: Booking[];
  reviews: Review[];
  usersCount: number | null;
  onOpenBookings: () => void;
}

function Stat({
  Icon,
  label,
  value,
  note,
}: {
  Icon: LucideIcon;
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <article className="stat">
      <span className="stat__icon">
        <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
      </span>
      <span className="stat__label">{label}</span>
      <strong className="stat__value">{value}</strong>
      {note && <span className="stat__note">{note}</span>}
    </article>
  );
}

/** Gráfico de barras simple, sin librerías. Cada barra tiene su valor escrito para lectores de pantalla. */
function BarChart({
  points,
  format,
  variant,
}: {
  points: MonthPoint[];
  format: (v: number) => string;
  variant?: 'olive';
}) {
  const max = Math.max(...points.map((point) => point.value), 1);
  return (
    <div className={`chart ${variant === 'olive' ? 'chart--olive' : ''}`} role="list">
      {points.map((point) => (
        <div
          className="chart__col"
          key={point.key}
          role="listitem"
          aria-label={`${point.label}: ${format(point.value)}`}
        >
          <div className="chart__bar-wrap">
            <div
              className={`chart__bar ${point.current ? 'chart__bar--current' : ''}`}
              style={{ height: `${(point.value / max) * 100}%` }}
            >
              {point.value > 0 && <span className="chart__value">{format(point.value)}</span>}
            </div>
          </div>
          <span className="chart__label">{point.label}</span>
        </div>
      ))}
    </div>
  );
}

const compactMoney = (value: number) =>
  value >= 1_000_000
    ? `$${(value / 1_000_000).toFixed(1).replace('.', ',')}M`
    : value >= 1000
      ? `$${Math.round(value / 1000)}k`
      : money(value);

export function Dashboard({ bookings, reviews, usersCount, onOpenBookings }: Props) {
  const today = new Date();
  const stays = bookings.map((booking) => ({ ...booking, ...stayDates(booking) }));
  const guestStays = activeGuestStays(stays);
  const pending = guestStays.filter((stay) => stay.estado === 'pendiente');
  const upcoming = guestStays
    .filter((stay) => stay.end >= today)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const confirmedThisYear = guestStays.filter(
    (stay) => stay.estado === 'confirmada' && stay.start.getFullYear() === today.getFullYear(),
  );
  const income = confirmedThisYear.reduce((sum, stay) => sum + (stay.precioTotal || 0), 0);
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.puntuacion, 0) / reviews.length
    : 0;

  const confirmedStays = guestStays.filter((stay) => stay.estado === 'confirmada');
  const incomeSeries = monthlySeries(confirmedStays, (stay) => stay.precioTotal || 0, today);
  const bookingSeries = monthlySeries(guestStays, () => 1, today);

  return (
    <>
      <div className="stats">
        <Stat Icon={Clock} label="Pendientes" value={String(pending.length)} note="Esperan tu confirmación" />
        <Stat
          Icon={CalendarCheck}
          label="Próximas estadías"
          value={String(upcoming.length)}
          note="Pendientes y confirmadas"
        />
        <Stat
          Icon={Wallet}
          label={`Ingresos ${today.getFullYear()}`}
          value={compactMoney(income)}
          note="Solo reservas confirmadas"
        />
        <Stat
          Icon={Percent}
          label="Ocupación del mes"
          value={`${monthOccupancy(stays, today)}%`}
          note="Noches ocupadas o bloqueadas"
        />
        <Stat
          Icon={Users}
          label="Usuarios"
          value={usersCount === null ? '—' : String(usersCount)}
          note="Cuentas registradas"
        />
        <Stat
          Icon={Star}
          label="Reseñas"
          value={reviews.length ? average.toFixed(1) : '—'}
          note={`${reviews.length} ${reviews.length === 1 ? 'reseña' : 'reseñas'}`}
        />
      </div>

      <div className="admin-grid admin-grid--2">
        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Ingresos confirmados por mes</h2>
          </div>
          <BarChart points={incomeSeries} format={compactMoney} />
        </section>
        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Reservas por mes de ingreso</h2>
          </div>
          <BarChart points={bookingSeries} format={(value) => String(value)} variant="olive" />
        </section>
      </div>

      <section className="panel" style={{ marginTop: '1.4rem' }}>
        <div className="panel__head">
          <h2 className="panel__title">Próximas llegadas</h2>
          <button className="btn btn--outline btn--sm" onClick={onOpenBookings}>
            Ver todas las reservas
          </button>
        </div>
        {upcoming.length === 0 ? (
          <p className="panel__hint">No hay estadías próximas.</p>
        ) : (
          <ul className="list">
            {upcoming.slice(0, 6).map((stay) => (
              <li className="list__item" key={stay.id}>
                <div className="list__main">
                  <strong>{stay.userName || stay.userEmail}</strong>
                  <span>
                    {shortDate(stay.start)} → {shortDate(stay.end)} · {nightsOf(stay)} noches ·{' '}
                    {stay.cantidadPersonas} personas · {money(stay.precioTotal)}
                  </span>
                </div>
                <StatusBadge booking={stay} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
