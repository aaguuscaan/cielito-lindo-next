'use client';

import { useEffect, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { getReviews } from '@/lib/firestore';
import { useAuth } from '@/hooks/useAuth';
import type { Review } from '@/types';

export function Reviews() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  useEffect(() => {
    getReviews()
      .then(setReviews)
      .catch(() => setReviews([]));
  }, []);
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + (review.puntuacion || 5), 0) / reviews.length
    : 5;
  async function publish() {
    if (!user) {
      dispatchEvent(new Event('open-login'));
      return;
    }
    if (comment.trim().length < 10) return;
    await addDoc(collection(db, 'reviews'), {
      userId: user.uid,
      usuario: user.displayName ?? user.email?.split('@')[0] ?? 'Anónimo',
      comentario: comment.trim(),
      puntuacion: rating,
      fecha: serverTimestamp(),
    });
    setComment('');
    setReviews(await getReviews());
  }
  return (
    <section id="resenas">
      <div className="section-inner">
        <div className="fade-up">
          <span className="section-label">Reseñas</span>
          <h2 className="section-title">
            Lo que dicen <em>nuestros huéspedes</em>
          </h2>
        </div>
        <div className="reviews-header fade-up">
          <div className="reviews-score">
            <div className="reviews-score__num">{average.toFixed(1)}</div>
            <div className="reviews-score__stars">★★★★★</div>
            <div className="reviews-score__count">{reviews.length || '0'} reseñas</div>
          </div>
          <p className="section-subtitle">
            Experiencias reales de familias y parejas que eligieron las sierras de Córdoba para reconectar.
          </p>
        </div>
        <div className="reviews-grid">
          {reviews.map((review) => (
            <article className="review-card" key={review.id}>
              <div className="review-card__header">
                <div className="review-avatar">{review.usuario[0]?.toUpperCase()}</div>
                <div>
                  <div className="review-name">{review.usuario}</div>
                  <div className="review-date">
                    {review.fecha?.toDate().toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}
                  </div>
                </div>
                <div className="review-stars">{'★'.repeat(review.puntuacion)}</div>
              </div>
              <p className="review-text">{review.comentario}</p>
            </article>
          ))}
        </div>
        <div className="review-form-section fade-up">
          <div className="review-form-title">Dejá tu reseña</div>
          <div className="star-rating">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                className={`star-input ${star <= rating ? 'active' : ''}`}
                key={star}
                onClick={() => setRating(star)}
                aria-label={`${star} estrella`}
              >
                ★
              </button>
            ))}
          </div>
          <div className="form-field">
            <textarea
              className="form-input"
              rows={4}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Contá tu experiencia en Cielito Lindo..."
            />
          </div>
          <button className="btn-submit" onClick={publish}>
            Publicar reseña
          </button>
        </div>
      </div>
    </section>
  );
}
