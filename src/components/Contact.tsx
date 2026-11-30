'use client';

import { FormEvent, useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { createContactMessage } from '@/lib/firestore';
import { SITE, whatsappLink } from '@/lib/site';

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function Contact() {
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Se guarda el formulario antes del await: después React ya no tiene event.currentTarget.
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const data = {
      nombre: String(form.get('name') ?? '').trim(),
      email: String(form.get('email') ?? '').trim(),
      telefono: String(form.get('phone') ?? '').trim(),
      mensaje: String(form.get('message') ?? '').trim(),
    };
    if (!data.nombre || !data.mensaje || !EMAIL_PATTERN.test(data.email)) {
      setStatus({ type: 'error', text: 'Completá tu nombre, un email válido y el mensaje.' });
      return;
    }

    setSending(true);
    setStatus(null);
    try {
      await createContactMessage(data);
      formElement.reset();
      setStatus({ type: 'success', text: '¡Mensaje enviado! Te respondemos pronto.' });
    } catch {
      setStatus({
        type: 'error',
        text: 'No se pudo enviar el mensaje. Probá de nuevo o escribinos por WhatsApp.',
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="section" id="contacto">
      <div className="container contact">
        <div className="reveal">
          <span className="eyebrow">Contacto</span>
          <h2 className="title">
            ¿Tenés <em>preguntas</em>?
          </h2>
          <div className="divider" />
          <p className="lead">Escribinos y te ayudamos a planificar tu estadía en las sierras.</p>
          <ul className="contact__list">
            <li className="contact__item">
              <span className="feature__icon">
                <Phone size={19} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div>
                <small>WhatsApp</small>
                <a
                  href={whatsappLink('¡Hola! Quería hacer una consulta sobre Cielito Lindo.')}
                  target="_blank"
                  rel="noreferrer"
                >
                  {SITE.whatsappDisplay}
                </a>
              </div>
            </li>
            <li className="contact__item">
              <span className="feature__icon">
                <Mail size={19} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div>
                <small>Email</small>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </div>
            </li>
            <li className="contact__item">
              <span className="feature__icon">
                <MapPin size={19} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div>
                <small>Ubicación</small>
                <span>{SITE.address}</span>
              </div>
            </li>
          </ul>
        </div>

        <form className="card reveal" onSubmit={submit} noValidate>
          <label className="field">
            <span className="field__label">Nombre completo</span>
            <input className="input" name="name" required maxLength={100} autoComplete="name" />
          </label>
          <label className="field">
            <span className="field__label">Email</span>
            <input
              className="input"
              name="email"
              type="email"
              required
              maxLength={150}
              autoComplete="email"
              placeholder="tu@email.com"
            />
          </label>
          <label className="field">
            <span className="field__label">Teléfono (opcional)</span>
            <input className="input" name="phone" type="tel" maxLength={40} autoComplete="tel" />
          </label>
          <label className="field">
            <span className="field__label">Mensaje</span>
            <textarea
              className="input"
              name="message"
              required
              rows={5}
              maxLength={2000}
              placeholder="Contanos qué necesitás..."
            />
          </label>
          <button className="btn btn--dark btn--block" disabled={sending}>
            {sending ? 'Enviando…' : 'Enviar mensaje'}
          </button>
          {status && (
            <p className={`form-message form-message--${status.type}`} role="status">
              {status.text}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
