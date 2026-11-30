'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { logout } from '@/lib/auth';
import { useAuth } from '@/hooks/useAuth';

const LINKS = [
  ['sobre', 'Sobre nosotros'],
  ['galeria', 'Galería'],
  ['servicios', 'Servicios'],
  ['disponibilidad', 'Reservar'],
  ['resenas', 'Reseñas'],
  ['contacto', 'Contacto'],
];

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
  localStorage.setItem('theme', next);
  dispatchEvent(new Event(THEME_EVENT));
}

export function Navbar() {
  const { user } = useAuth();
  const dark = useSyncExternalStore(subscribeTheme, isDarkTheme, () => false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // Se guarda para qué usuario se comprobó el rol, así no queda "admin" de una sesión anterior.
  const [adminUid, setAdminUid] = useState<string | null>(null);
  const isAdmin = !!user && adminUid === user.uid;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, 'users', user.uid))
      .then((snapshot) => setAdminUid(snapshot.data()?.rol === 'admin' ? user.uid : null))
      .catch(() => setAdminUid(null));
  }, [user]);

  return (
    <>
      <nav className={`navbar ${scrolled ? 'scrolled' : ''}`} id="navbar">
        <a className="navbar__logo" href="#hero">
          Cielito Lindo
        </a>

        <div className={`navbar__links ${open ? 'open' : ''}`} id="nav-links">
          {LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
        </div>

        <div className="navbar__actions">
          <button className="btn-theme" onClick={toggleTheme} aria-label="Cambiar tema">
            {dark ? '☀️' : '🌙'}
          </button>

          {user ? (
            <div className="nav-user-menu" style={{ display: 'flex' }}>
              <span className="nav-username">{user.displayName ?? user.email}</span>
              {isAdmin && (
                <Link className="btn-nav-admin" style={{ display: 'inline-block' }} href="/admin">
                  Admin
                </Link>
              )}
              <button className="btn-logout" onClick={() => logout()}>
                Salir
              </button>
            </div>
          ) : (
            <button className="btn-nav-login" onClick={() => dispatchEvent(new Event('open-login'))}>
              Ingresar
            </button>
          )}

          <button className="btn-hamburger" id="hamburger" onClick={() => setOpen(true)} aria-label="Menú">
            <span />
            <span />
            <span />
          </button>
        </div>
      </nav>

      <button className="close-menu" id="close-menu" onClick={() => setOpen(false)} aria-label="Cerrar menú">
        ×
      </button>
    </>
  );
}
