'use client';

import { FormEvent, useState } from 'react';
import { createContactMessage } from '@/lib/firestore';

export function Contact() {
  const [message, setMessage] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await createContactMessage({
      nombre: String(form.get('name')),
      email: String(form.get('email')),
      telefono: String(form.get('phone')),
      mensaje: String(form.get('message')),
    });
    event.currentTarget.reset();
    setMessage('¡Mensaje enviado! Te respondemos pronto.');
  }
  return (
    <section id="contacto">
      <div className="section-inner contact-grid">
        <div className="contact-info fade-up">
          <span className="section-label">Contacto</span>
          <h2 className="section-title">
            ¿Tenés <em>preguntas</em>?
          </h2>
          <div className="divider" />
          <p className="section-subtitle">
            Estamos disponibles para ayudarte a planificar tu estadía perfecta en las sierras.
          </p>
          <div className="contact-item">
            <span className="contact-icon">📍</span>
            <div>
              <div className="contact-item-title">Ubicación</div>
              <div className="contact-item-value">Villa Yacanto, Córdoba, Argentina</div>
            </div>
          </div>
          <div className="contact-item">
            <span className="contact-icon">📱</span>
            <div>
              <div className="contact-item-title">WhatsApp</div>
              <div className="contact-item-value">+54 9 351 600-0000</div>
            </div>
          </div>
          <div className="contact-item">
            <span className="contact-icon">✉️</span>
            <div>
              <div className="contact-item-title">Email</div>
              <div className="contact-item-value">hola@cielitolindo.com.ar</div>
            </div>
          </div>
        </div>
        <form className="contact-form fade-up" onSubmit={submit}>
          <label className="form-label">
            Nombre completo
            <input className="form-input" name="name" required placeholder="Tu nombre" />
          </label>
          <label className="form-label">
            Email
            <input className="form-input" name="email" type="email" required placeholder="tu@email.com" />
          </label>
          <label className="form-label">
            Teléfono
            <input className="form-input" name="phone" placeholder="+54 9 ..." />
          </label>
          <label className="form-label">
            Mensaje
            <textarea
              className="form-input"
              name="message"
              required
              rows={5}
              placeholder="Contanos qué necesitás..."
            />
          </label>
          <button className="btn-submit">Enviar mensaje</button>
          {message && <p>{message}</p>}
        </form>
      </div>
    </section>
  );
}
