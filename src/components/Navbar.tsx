'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { LayoutDashboard, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { logout } from '@/lib/auth';
import { useAuth, useIsAdmin } from '@/hooks/useAuth';
import { Logo } from '@/components/ui/Logo';
import { openLogin } from '@/components/LoginModal';

const LINKS = [
  ['sobre', 'Sobre nosotros'],
  ['galeria', 'Galería'],
  ['servicios', 'Servicios'],
  ['disponibilidad', 'Reservar'],
  ['resenas', 'Reseñas'],
  ['ubicacion', 'Ubicación'],
  ['contacto', 'Contacto'],
] as const;

// El tema vive en <html data-theme="...">: lo pone un script en layout.tsx antes de pintar
// (así no hay parpadeo) y el botón lo cambia y avisa con el evento 'themechange'.
const THEME_EVENT = 'themechange';
const subscribeTheme = (onChange: () => void) => {
  addEventListener(THEME_EVENT, onChange);
  return () => removeEventListener(THEME_EVENT, onChange);
};
const isDarkTheme = () => document.documentElement.dataset.theme === 'dark';

function toggleTheme() {
  const next = isDarkTheme() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem('theme', next);
  } catch {
    // Sin localStorage (modo privado): el tema dura hasta recargar.
  }
  dispatchEvent(new Event(THEME_EVENT));
}

export function Navbar() {
  const { user } = useAuth();
  const { isAdmin } = useIsAdmin(user);
  const dark = useSyncExternalStore(subscribeTheme, isDarkTheme, () => false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // El menú del celular se cierra con Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={`navbar ${scrolled ? 'scrolled' : ''} ${open ? 'menu-open' : ''}`}>
      <nav className="navbar__inner" aria-label="Principal">
        <a href="#inicio" aria-label="Cielito Lindo — inicio">
          <Logo tone="auto" />
        </a>

        <ul className={`navbar__links ${open ? 'open' : ''}`} id="nav-links">
          {LINKS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} onClick={() => setOpen(false)}>
                {label}
              </a>
            </li>
          ))}
          {/* En el celular, estas opciones viven dentro del menú (en la barra no entran). */}
          <li className="mobile-only">
            <button className="navbar__menu-btn" onClick={toggleTheme}>
              {dark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
              {dark ? 'Tema claro' : 'Tema oscuro'}
            </button>
          </li>
          {user && isAdmin && (
            <li className="mobile-only">
              <Link className="navbar__menu-btn" href="/admin">
                <LayoutDashboard size={16} aria-hidden="true" /> Panel de administración
              </Link>
            </li>
          )}
          {user && (
            <li className="mobile-only">
              <button
                className="navbar__menu-btn"
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
              >
                <LogOut size={16} aria-hidden="true" /> Cerrar sesión
              </button>
            </li>
          )}
        </ul>

        <div className="navbar__actions">
          <button
            className="icon-btn desktop-only"
            onClick={toggleTheme}
            aria-label={dark ? 'Usar tema claro' : 'Usar tema oscuro'}
            title={dark ? 'Tema claro' : 'Tema oscuro'}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {user ? (
            <div className="nav-user desktop-only">
              <span className="nav-user__name">{user.displayName ?? user.email}</span>
              {isAdmin && (
                <Link className="btn btn--outline" href="/admin">
                  <LayoutDashboard size={15} aria-hidden="true" />
                  Panel
                </Link>
              )}
              <button className="icon-btn" onClick={() => logout()} aria-label="Cerrar sesión" title="Salir">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button className="btn btn--outline" onClick={openLogin}>
              Ingresar
            </button>
          )}

          <button
            className="icon-btn nav-toggle"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            aria-controls="nav-links"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>
    </header>
  );
}
