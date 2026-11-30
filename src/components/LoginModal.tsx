'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { authErrorMessage, login, loginWithGoogle, register, resetPassword } from '@/lib/auth';
import { showToast } from '@/components/ui/Toaster';

const OPEN_EVENT = 'open-login';

/** Abre el modal de ingreso desde cualquier parte del sitio. */
export const openLogin = () => dispatchEvent(new Event(OPEN_EVENT));

type Tab = 'login' | 'register';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

export function LoginModal() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const listener = () => {
      setError('');
      setOpen(true);
    };
    addEventListener(OPEN_EVENT, listener);
    return () => removeEventListener(OPEN_EVENT, listener);
  }, []);

  // Escape cierra; el foco va al primer campo y la página de fondo no scrollea.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>('input, button.btn-google')?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus();
    };
  }, [open]);

  async function run(action: () => Promise<unknown>, successMessage: string) {
    setBusy(true);
    setError('');
    try {
      await action();
      setOpen(false);
      showToast(successMessage, 'success');
    } catch (caught) {
      console.error(caught);
      setError(authErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    if (tab === 'login') {
      run(() => login(email, password), '¡Hola de nuevo!');
    } else {
      const name = String(form.get('name')).trim();
      run(
        () => register(name, email, String(form.get('phone') ?? '').trim(), password),
        '¡Tu cuenta está lista!',
      );
    }
  }

  async function forgotPassword() {
    const email = emailRef.current?.value.trim();
    if (!email) {
      setError('Escribí tu email arriba y volvé a tocar “¿Olvidaste tu contraseña?”.');
      return;
    }
    try {
      await resetPassword(email);
      setError('');
      showToast('Te enviamos un email para cambiar la contraseña.', 'success');
    } catch (caught) {
      setError(authErrorMessage(caught));
    }
  }

  if (!open) return null;
  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div className="modal" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="login-title">
        <button className="modal__close" onClick={() => setOpen(false)} aria-label="Cerrar">
          <X size={18} />
        </button>
        <h2 className="modal__title" id="login-title">
          Bienvenido
        </h2>
        <p className="modal__subtitle">Ingresá para reservar y dejar tu reseña.</p>

        <div className="tabs" role="tablist">
          {(['login', 'register'] as const).map((value) => (
            <button
              key={value}
              role="tab"
              aria-selected={tab === value}
              onClick={() => {
                setTab(value);
                setError('');
              }}
            >
              {value === 'login' ? 'Ingresar' : 'Registrarse'}
            </button>
          ))}
        </div>

        <button
          className="btn-google"
          type="button"
          disabled={busy}
          onClick={() => run(loginWithGoogle, '¡Ingresaste con Google!')}
        >
          <GoogleIcon /> Continuar con Google
        </button>
        <div className="or">o con email</div>

        <form onSubmit={submit}>
          {tab === 'register' && (
            <label className="field">
              <span className="field__label">Nombre completo</span>
              <input className="input" name="name" required maxLength={80} autoComplete="name" />
            </label>
          )}
          <label className="field">
            <span className="field__label">Email</span>
            <input
              ref={emailRef}
              className="input"
              name="email"
              type="email"
              required
              placeholder="tu@email.com"
              autoComplete="email"
            />
          </label>
          {tab === 'register' && (
            <label className="field">
              <span className="field__label">Teléfono</span>
              <input
                className="input"
                name="phone"
                type="tel"
                maxLength={30}
                placeholder="+54 9 351 000 0000"
                autoComplete="tel"
              />
            </label>
          )}
          <label className="field">
            <span className="field__label">Contraseña</span>
            <input
              className="input"
              name="password"
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            />
          </label>
          <button className="btn btn--dark btn--block" disabled={busy}>
            {busy ? 'Un momento…' : tab === 'login' ? 'Ingresar' : 'Crear cuenta'}
          </button>
          {error && (
            <p className="form-message form-message--error" role="alert">
              {error}
            </p>
          )}
        </form>

        {tab === 'login' && (
          <div className="modal__foot">
            <button className="link-btn" type="button" onClick={forgotPassword}>
              ¿Olvidaste tu contraseña?
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
