'use client';

import { useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { deleteBooking, updateBookingStatus } from '@/lib/firestore';
import { phoneToWhatsApp } from '@/lib/stats';
import { money } from '@/lib/site';
import { showToast } from '@/components/ui/Toaster';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { ACTION_ERROR, StatusBadge, nightsOf, shortDate } from './shared';
import type { Booking, BookingStatus } from '@/types';

type Filter = 'todas' | BookingStatus | 'bloqueos';
const FILTERS: Filter[] = ['todas', 'pendiente', 'confirmada', 'cancelada', 'bloqueos'];

interface Props {
  bookings: Booking[];
  onChange: (bookings: Booking[]) => void;
}

function guestMessage(booking: Booking) {
  const start = shortDate(booking.fechaIngreso.toDate());
  const end = shortDate(booking.fechaSalida.toDate());
  const name = booking.userName ? ` ${booking.userName.split(' ')[0]}` : '';
  return booking.estado === 'confirmada'
    ? `¡Hola${name}! Te escribimos de Cielito Lindo: tu reserva del ${start} al ${end} está confirmada. ¡Te esperamos!`
    : `¡Hola${name}! Te escribimos de Cielito Lindo por tu solicitud de reserva del ${start} al ${end} (${money(booking.precioTotal)}).`;
}

export function BookingsPanel({ bookings, onChange }: Props) {
  const [filter, setFilter] = useState<Filter>('todas');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const text = search.trim().toLowerCase();
  const visible = bookings.filter((booking) => {
    if (filter === 'bloqueos' && !booking.esBloqueo) return false;
    if (filter !== 'todas' && filter !== 'bloqueos' && (booking.esBloqueo || booking.estado !== filter))
      return false;
    if (!text) return true;
    return [booking.userName, booking.userEmail, booking.telefono, booking.notas].some((value) =>
      value?.toLowerCase().includes(text),
    );
  });

  async function changeStatus(booking: Booking, estado: BookingStatus) {
    setBusyId(booking.id);
    try {
      await updateBookingStatus(booking.id, estado);
      onChange(bookings.map((item) => (item.id === booking.id ? { ...item, estado } : item)));
      showToast(estado === 'confirmada' ? 'Reserva confirmada.' : 'Reserva cancelada.', 'success');
    } catch {
      showToast(ACTION_ERROR, 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function remove(booking: Booking) {
    const what = booking.esBloqueo
      ? 'este bloqueo de fechas'
      : `la reserva de ${booking.userName || booking.userEmail}`;
    if (!confirm(`¿Eliminar ${what}? No se puede deshacer.`)) return;
    setBusyId(booking.id);
    try {
      await deleteBooking(booking.id);
      onChange(bookings.filter((item) => item.id !== booking.id));
      showToast('Eliminado.', 'success');
    } catch {
      showToast(ACTION_ERROR, 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="panel">
      <div className="panel__head">
        <div className="chips" role="group" aria-label="Filtrar por estado">
          {FILTERS.map((value) => (
            <button
              key={value}
              className="chip"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <input
          className="input search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por nombre, email o teléfono"
          aria-label="Buscar reservas"
        />
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Huésped</th>
              <th>Fechas</th>
              <th>Personas</th>
              <th>Total</th>
              <th>Estado</th>
              <th>
                <span className="visually-hidden">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="panel__hint" style={{ textAlign: 'center', padding: '2rem' }}>
                  No hay reservas para mostrar.
                </td>
              </tr>
            )}
            {visible.map((booking) => {
              const whatsapp = booking.telefono ? phoneToWhatsApp(booking.telefono) : null;
              const busy = busyId === booking.id;
              return (
                <tr key={booking.id}>
                  <td data-label="Huésped">
                    <strong>
                      {booking.esBloqueo ? 'Fechas bloqueadas' : booking.userName || 'Sin nombre'}
                    </strong>
                    {!booking.esBloqueo && (
                      <small>
                        {booking.userEmail}
                        {booking.telefono && ` · ${booking.telefono}`}
                      </small>
                    )}
                    {booking.notas && <small className="notes">“{booking.notas}”</small>}
                  </td>
                  <td data-label="Fechas">
                    {shortDate(booking.fechaIngreso.toDate())} → {shortDate(booking.fechaSalida.toDate())}
                    <small>
                      {nightsOf(booking)} {nightsOf(booking) === 1 ? 'noche' : 'noches'}
                    </small>
                  </td>
                  <td data-label="Personas">{booking.esBloqueo ? '—' : booking.cantidadPersonas}</td>
                  <td data-label="Total">{booking.esBloqueo ? '—' : money(booking.precioTotal)}</td>
                  <td data-label="Estado">
                    <StatusBadge booking={booking} />
                  </td>
                  <td data-label="Acciones">
                    <div className="actions">
                      {!booking.esBloqueo && (
                        <>
                          <button
                            className="action action--confirm"
                            title="Confirmar"
                            aria-label="Confirmar reserva"
                            disabled={busy || booking.estado === 'confirmada'}
                            onClick={() => changeStatus(booking, 'confirmada')}
                          >
                            <Check size={16} />
                          </button>
                          <button
                            className="action action--cancel"
                            title="Cancelar"
                            aria-label="Cancelar reserva"
                            disabled={busy || booking.estado === 'cancelada'}
                            onClick={() => changeStatus(booking, 'cancelada')}
                          >
                            <X size={16} />
                          </button>
                          {whatsapp && (
                            <a
                              className="action action--whatsapp"
                              title="Escribir por WhatsApp"
                              aria-label="Escribir al huésped por WhatsApp"
                              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(guestMessage(booking))}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <WhatsAppIcon size={15} />
                            </a>
                          )}
                        </>
                      )}
                      <button
                        className="action action--delete"
                        title="Eliminar"
                        aria-label="Eliminar"
                        disabled={busy}
                        onClick={() => remove(booking)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
