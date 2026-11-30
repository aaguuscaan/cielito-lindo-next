'use client';

import { Mail, MailOpen, Reply, Trash2 } from 'lucide-react';
import { deleteContactMessage, markMessageRead } from '@/lib/firestore';
import { showToast } from '@/components/ui/Toaster';
import { ACTION_ERROR } from './shared';
import type { ContactMessage } from '@/types';

interface Props {
  messages: ContactMessage[];
  onChange: (messages: ContactMessage[]) => void;
}

export function MessagesPanel({ messages, onChange }: Props) {
  async function toggleRead(message: ContactMessage) {
    try {
      await markMessageRead(message.id, !message.leido);
      onChange(messages.map((item) => (item.id === message.id ? { ...item, leido: !item.leido } : item)));
    } catch {
      showToast(ACTION_ERROR, 'error');
    }
  }

  async function remove(message: ContactMessage) {
    if (!confirm(`¿Eliminar el mensaje de ${message.nombre}?`)) return;
    try {
      await deleteContactMessage(message.id);
      onChange(messages.filter((item) => item.id !== message.id));
      showToast('Mensaje eliminado.', 'success');
    } catch {
      showToast(ACTION_ERROR, 'error');
    }
  }

  return (
    <section className="panel">
      <p className="panel__hint">Mensajes que llegan desde el formulario de contacto de la página.</p>
      {messages.length === 0 && <p className="panel__hint">No hay mensajes.</p>}
      {messages.map((message) => (
        <article className={`entry ${message.leido ? '' : 'entry--unread'}`} key={message.id}>
          <div className="entry__head">
            {!message.leido && <span className="dot-unread" aria-label="Sin leer" />}
            <div>
              <strong>{message.nombre}</strong>
              <div className="review__date">
                {message.email}
                {message.telefono && ` · ${message.telefono}`}
                {message.fecha &&
                  ` · ${message.fecha.toDate().toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' })}`}
              </div>
            </div>
            <div className="actions">
              <a
                className="action action--neutral"
                href={`mailto:${message.email}?subject=${encodeURIComponent('Cielito Lindo — respuesta a tu consulta')}`}
                aria-label="Responder por email"
                title="Responder por email"
              >
                <Reply size={15} />
              </a>
              <button
                className="action action--neutral"
                onClick={() => toggleRead(message)}
                aria-label={message.leido ? 'Marcar como no leído' : 'Marcar como leído'}
                title={message.leido ? 'Marcar como no leído' : 'Marcar como leído'}
              >
                {message.leido ? <Mail size={15} /> : <MailOpen size={15} />}
              </button>
              <button
                className="action action--delete"
                onClick={() => remove(message)}
                aria-label="Eliminar mensaje"
                title="Eliminar"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
          <p className="entry__text">{message.mensaje}</p>
        </article>
      ))}
    </section>
  );
}
