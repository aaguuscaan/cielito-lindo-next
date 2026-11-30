'use client';

import { useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

const EVENT = 'app-toast';

/** Muestra un aviso breve abajo de la pantalla. Se puede llamar desde cualquier componente. */
export function showToast(message: string, type: ToastType = 'info') {
  dispatchEvent(new CustomEvent<Omit<ToastItem, 'id'>>(EVENT, { detail: { message, type } }));
}

const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    let nextId = 0;
    const listener = (event: Event) => {
      const { message, type } = (event as CustomEvent<Omit<ToastItem, 'id'>>).detail;
      const id = ++nextId;
      setToasts((current) => [...current, { id, message, type }]);
      setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4500);
    };
    addEventListener(EVENT, listener);
    return () => removeEventListener(EVENT, listener);
  }, []);

  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.type];
        return (
          <div key={toast.id} className={`toast toast--${toast.type}`}>
            <Icon size={18} aria-hidden="true" />
            {toast.message}
          </div>
        );
      })}
    </div>
  );
}
