'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  CalendarDays,
  ClipboardList,
  ExternalLink,
  Images,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Settings,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { useAuth, useIsAdmin } from '@/hooks/useAuth';
import { logout } from '@/lib/auth';
import { countUsers, getAllBookings, getAllReviews, getCabin, getContactMessages } from '@/lib/firestore';
import { Logo } from '@/components/ui/Logo';
import { Toaster } from '@/components/ui/Toaster';
import { Dashboard } from '@/components/admin/Dashboard';
import { BookingsPanel } from '@/components/admin/BookingsPanel';
import { CalendarPanel } from '@/components/admin/CalendarPanel';
import { SettingsPanel } from '@/components/admin/SettingsPanel';
import { GalleryPanel } from '@/components/admin/GalleryPanel';
import { ReviewsPanel } from '@/components/admin/ReviewsPanel';
import { MessagesPanel } from '@/components/admin/MessagesPanel';
import type { Booking, Cabin, ContactMessage, Review } from '@/types';
import './admin.css';

type Section = 'dashboard' | 'reservas' | 'calendario' | 'configuracion' | 'galeria' | 'resenas' | 'mensajes';

const SECTIONS: { id: Section; label: string; Icon: LucideIcon; description: string }[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    Icon: LayoutDashboard,
    description: 'Resumen de reservas, ingresos y ocupación.',
  },
  {
    id: 'reservas',
    label: 'Reservas',
    Icon: ClipboardList,
    description: 'Confirmá, cancelá o contactá a cada huésped.',
  },
  {
    id: 'calendario',
    label: 'Calendario',
    Icon: CalendarDays,
    description: 'Ocupación por día y bloqueo de fechas.',
  },
  {
    id: 'configuracion',
    label: 'Configuración',
    Icon: Settings,
    description: 'Precios por noche y descripción de la cabaña.',
  },
  { id: 'galeria', label: 'Galería', Icon: Images, description: 'Fotos que se muestran en la página.' },
  {
    id: 'resenas',
    label: 'Reseñas',
    Icon: Star,
    description: 'Moderación de las opiniones de los huéspedes.',
  },
  { id: 'mensajes', label: 'Mensajes', Icon: Mail, description: 'Consultas del formulario de contacto.' },
];

interface AdminData {
  bookings: Booking[];
  reviews: Review[];
  messages: ContactMessage[];
  cabin: Cabin;
  usersCount: number | null;
}

export default function AdminPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { isAdmin, checking } = useIsAdmin(user);
  const [section, setSection] = useState<Section>('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [data, setData] = useState<AdminData | null>(null);
  const [loadError, setLoadError] = useState(false);

  // Solo entra quien tiene sesión y rol de administrador; el resto vuelve a la página.
  // (Las reglas de Firestore igual bloquean cualquier lectura o escritura de quien no es admin.)
  const allowed = !loading && !checking && !!user && isAdmin;
  useEffect(() => {
    if (loading || checking) return;
    if (!user || !isAdmin) router.replace('/');
  }, [loading, checking, user, isAdmin, router]);

  useEffect(() => {
    if (!allowed) return;
    Promise.all([
      getAllBookings(),
      getAllReviews(),
      getContactMessages(),
      getCabin(),
      countUsers().catch(() => null),
    ])
      .then(([bookings, reviews, messages, cabin, usersCount]) =>
        setData({ bookings, reviews, messages, cabin, usersCount }),
      )
      .catch((error) => {
        console.error('Error al cargar el panel', error);
        setLoadError(true);
      });
  }, [allowed]);

  if (!allowed) return <div className="admin-loading">Verificando acceso…</div>;

  const update =
    <K extends keyof AdminData>(key: K) =>
    (value: AdminData[K]) =>
      setData((current) => (current ? { ...current, [key]: value } : current));

  const pendingCount =
    data?.bookings.filter((booking) => !booking.esBloqueo && booking.estado === 'pendiente').length ?? 0;
  const unreadCount = data?.messages.filter((message) => !message.leido).length ?? 0;
  const badges: Partial<Record<Section, number>> = { reservas: pendingCount, mensajes: unreadCount };
  const current = SECTIONS.find((item) => item.id === section)!;

  function go(next: Section) {
    setSection(next);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="admin">
      <aside className={`admin-sidebar ${menuOpen ? 'open' : ''}`} aria-label="Menú del panel">
        <Logo tone="light" />
        <span className="admin-sidebar__label">Panel de administrador</span>
        <ul className="admin-nav">
          {SECTIONS.map(({ id, label, Icon }) => (
            <li key={id}>
              <button aria-current={section === id ? 'page' : undefined} onClick={() => go(id)}>
                <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                {label}
                {!!badges[id] && <span className="admin-nav__badge">{badges[id]}</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="admin-sidebar__bottom">
          <div className="admin-user">{user?.email}</div>
          <ul className="admin-nav">
            <li>
              <Link href="/">
                <ExternalLink size={18} strokeWidth={1.6} aria-hidden="true" /> Ver sitio
              </Link>
            </li>
            <li>
              <button onClick={() => logout().then(() => router.replace('/'))}>
                <LogOut size={18} strokeWidth={1.6} aria-hidden="true" /> Cerrar sesión
              </button>
            </li>
          </ul>
        </div>
      </aside>
      {menuOpen && <div className="admin-backdrop" onClick={() => setMenuOpen(false)} />}

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1>{current.label}</h1>
            <p>{current.description}</p>
          </div>
          <button
            className="icon-btn admin-menu-btn"
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menú"
          >
            <Menu size={18} />
          </button>
        </header>

        {loadError && (
          <p className="form-message form-message--error" role="alert">
            No se pudieron cargar los datos. Revisá que las reglas de Firestore estén publicadas y recargá la
            página.
          </p>
        )}
        {!data && !loadError && <p className="panel__hint">Cargando datos…</p>}

        {data && (
          <>
            {section === 'dashboard' && (
              <Dashboard
                bookings={data.bookings}
                reviews={data.reviews}
                usersCount={data.usersCount}
                onOpenBookings={() => go('reservas')}
              />
            )}
            {section === 'reservas' && (
              <BookingsPanel bookings={data.bookings} onChange={update('bookings')} />
            )}
            {section === 'calendario' && (
              <CalendarPanel bookings={data.bookings} onChange={update('bookings')} />
            )}
            {section === 'configuracion' && <SettingsPanel cabin={data.cabin} onChange={update('cabin')} />}
            {section === 'galeria' && user && (
              <GalleryPanel cabin={data.cabin} user={user} onChange={update('cabin')} />
            )}
            {section === 'resenas' && <ReviewsPanel reviews={data.reviews} onChange={update('reviews')} />}
            {section === 'mensajes' && (
              <MessagesPanel messages={data.messages} onChange={update('messages')} />
            )}
          </>
        )}
      </main>
      <Toaster />
    </div>
  );
}
