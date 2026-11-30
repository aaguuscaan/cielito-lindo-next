'use client';

import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { createReview, getReviews } from '@/lib/firestore';
import { openLogin } from '@/components/LoginModal';
import { showToast } from '@/components/ui/Toaster';
import type { Review } from '@/types';

const MIN_LENGTH = 10;
const MAX_LENGTH = 1000;

function Stars({ value, size = 15 }: { value: number; size?: number }) {
  const rounded = Math.round(value);
  return (
    <span className="stars" role="img" aria-label={`${value.toFixed(1)} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={size} fill={star <= rounded ? 'currentColor' : 'none'} aria-hidden="true" />
      ))}
    </span>
  );
}

export function Reviews() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getReviews()
      .then(setReviews)
      .catch(() => setReviews([]));
  }, []);

  const count = reviews?.length ?? 0;
  const average = count ? reviews!.reduce((sum, review) => sum + (review.puntuacion || 0), 0) / count : 0;

  async function publish(event: React.FormEvent) {
    event.preventDefault();
    if (!user) {
      openLogin();
      return;
    }
    const text = comment.trim();
    if (text.length < MIN_LENGTH) {
      setError(`Escribí al menos ${MIN_LENGTH} caracteres.`);
      return;
    }
    setSending(true);
    setError('');
    try {
      await createReview({
        userId: user.uid,
        usuario: (user.displayName ?? user.email?.split('@')[0] ?? 'Huésped').slice(0, 80),
        comentario: text,
        puntuacion: rating,
      });
      setComment('');
      setRating(5);
      setReviews(await getReviews());
      showToast('¡Gracias por tu reseña!', 'success');
    } catch {
      setError('No se pudo publicar la reseña. Intentá nuevamente.');
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="section" id="resenas">
      <div className="container">
        <div className="section-head reveal">
          <span className="eyebrow">Reseñas</span>
          <h2 className="title">
            Lo que dicen <em>nuestros huéspedes</em>
          </h2>
        </div>

        {count > 0 && (
          <div className="reviews-top reveal">
            <div className="score">
              <div className="score__value">{average.toFixed(1)}</div>
              <Stars value={average} size={17} />
              <small>
                {count} {count === 1 ? 'reseña' : 'reseñas'}
              </small>
            </div>
            <p className="lead" style={{ marginTop: 0 }}>
              Experiencias reales de familias, parejas y grupos de amigos que eligieron las sierras de Córdoba
              para descansar.
            </p>
          </div>
        )}

        {reviews === null ? (
          <p className="empty">Cargando reseñas…</p>
        ) : count === 0 ? (
          <p className="empty" style={{ marginBottom: '2.5rem' }}>
            Todavía no hay reseñas. ¿Te hospedaste en Cielito Lindo? Contá tu experiencia.
          </p>
        ) : (
          <ul className="reviews-grid">
            {reviews.map((review) => (
              <li className="review reveal" key={review.id}>
                <div className="review__head">
                  <span className="avatar" aria-hidden="true">
                    {review.usuario?.[0]?.toUpperCase() ?? '?'}
                  </span>
                  <div>
                    <div className="review__name">{review.usuario}</div>
                    <div className="review__date">
                      {review.fecha?.toDate().toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}
                    </div>
                  </div>
                  <Stars value={review.puntuacion} />
                </div>
                <p className="review__text">{review.comentario}</p>
              </li>
            ))}
          </ul>
        )}

        <form className="card review-form reveal" onSubmit={publish}>
          <h3>Dejá tu reseña</h3>
          <fieldset className="star-picker">
            <legend className="visually-hidden">Puntuación</legend>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                className={star <= rating ? 'active' : ''}
                key={star}
                onClick={() => setRating(star)}
                aria-label={`${star} ${star === 1 ? 'estrella' : 'estrellas'}`}
                aria-pressed={star === rating}
              >
                <Star size={26} fill={star <= rating ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            ))}
          </fieldset>
          <label className="field">
            <span className="visually-hidden">Comentario</span>
            <textarea
              className="input"
              rows={4}
              maxLength={MAX_LENGTH}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Contá tu experiencia en Cielito Lindo..."
            />
          </label>
          <button className="btn btn--dark" disabled={sending}>
            {sending ? 'Publicando…' : user ? 'Publicar reseña' : 'Ingresá para opinar'}
          </button>
          {error && (
            <p className="form-message form-message--error" role="alert">
              {error}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
