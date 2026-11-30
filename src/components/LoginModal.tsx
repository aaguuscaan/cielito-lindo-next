'use client';

import { FormEvent, useEffect, useState } from 'react';
import { login, loginWithGoogle, register } from '@/lib/auth';

/** Traduce los errores más comunes de Firebase al entrar con Google. */
function googleErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Se cerró la ventana de Google antes de terminar.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana de Google. Permití las ventanas emergentes para este sitio.';
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado en Firebase (Authentication → Configuración → Dominios autorizados).';
    case 'auth/operation-not-allowed':
      return 'El inicio de sesión con Google no está activado en Firebase.';
    case 'auth/network-request-failed':
      return 'No hay conexión. Probá de nuevo.';
    case 'permission-denied':
      return 'Entraste con Google, pero Firestore no dejó guardar tu usuario. Revisá que las reglas estén publicadas.';
    default:
      return `No se pudo iniciar sesión con Google${code ? ` (${code})` : ''}.`;
  }
}

export function LoginModal() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  useEffect(() => {
    const listener = () => setOpen(true);
    addEventListener('open-login', listener);
    return () => removeEventListener('open-login', listener);
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      if (tab === 'login') await login(String(form.get('email')), String(form.get('password')));
      else
        await register(
          String(form.get('name')),
          String(form.get('email')),
          String(form.get('phone')),
          String(form.get('password')),
        );
      setOpen(false);
    } catch {
      setError('No se pudo completar la operación. Revisá los datos e intentá nuevamente.');
    }
  }
  if (!open) return null;
  return (
    <div
      className="modal-overlay active"
      id="login-modal"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div className="modal">
        <button className="modal__close" onClick={() => setOpen(false)} aria-label="Cerrar">
          ×
        </button>
        <div className="modal__title">Bienvenido</div>
        <div className="modal__subtitle">Ingresá para poder reservar y dejar reseñas</div>
        <div className="modal-tabs">
          <button className={`modal-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => setTab('login')}>
            Ingresar
          </button>
          <button
            className={`modal-tab ${tab === 'register' ? 'active' : ''}`}
            onClick={() => setTab('register')}
          >
            Registrarse
          </button>
        </div>
        <form className="modal-tab-content active" onSubmit={submit}>
          {tab === 'login' ? (
            <>
              <button
                className="btn-google"
                type="button"
                onClick={() =>
                  loginWithGoogle()
                    .then(() => setOpen(false))
                    .catch((error) => {
                      console.error('Error al iniciar sesión con Google:', error);
                      setError(googleErrorMessage(error));
                    })
                }
              >
                Continuar con Google
              </button>
              <div className="divider-or">o con email</div>
            </>
          ) : (
            <label className="form-label">
              Nombre completo
              <input
                className="form-input"
                name="name"
                required
                placeholder="Tu nombre"
                autoComplete="name"
              />
            </label>
          )}
          <label className="form-label">
            Email
            <input
              className="form-input"
              name="email"
              type="email"
              required
              placeholder="tu@email.com"
              autoComplete="email"
            />
          </label>
          {tab === 'register' && (
            <label className="form-label">
              Teléfono
              <input
                className="form-input"
                name="phone"
                placeholder="+54 9 351 000 0000"
                autoComplete="tel"
              />
            </label>
          )}
          <label className="form-label">
            Contraseña
            <input
              className="form-input"
              name="password"
              type="password"
              required
              placeholder="••••••••"
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            />
          </label>
          {error && <p>{error}</p>}
          <button className="btn-submit">{tab === 'login' ? 'Ingresar' : 'Crear cuenta'}</button>
        </form>
      </div>
    </div>
  );
}
