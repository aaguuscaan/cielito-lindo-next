'use client';

import { Star, Trash2 } from 'lucide-react';
import { deleteReview } from '@/lib/firestore';
import { showToast } from '@/components/ui/Toaster';
import { ACTION_ERROR } from './shared';
import type { Review } from '@/types';

interface Props {
  reviews: Review[];
  onChange: (reviews: Review[]) => void;
}

export function ReviewsPanel({ reviews, onChange }: Props) {
  async function remove(review: Review) {
    if (!confirm(`¿Eliminar la reseña de ${review.usuario}?`)) return;
    try {
      await deleteReview(review.id);
      onChange(reviews.filter((item) => item.id !== review.id));
      showToast('Reseña eliminada.', 'success');
    } catch {
      showToast(ACTION_ERROR, 'error');
    }
  }

  return (
    <section className="panel">
      <p className="panel__hint">
        Las reseñas se publican al instante. Desde acá podés eliminar las que no correspondan.
      </p>
      {reviews.length === 0 && <p className="panel__hint">No hay reseñas todavía.</p>}
      {reviews.map((review) => (
        <article className="entry" key={review.id}>
          <div className="entry__head">
            <span className="avatar" aria-hidden="true">
              {review.usuario?.[0]?.toUpperCase() ?? '?'}
            </span>
            <div>
              <strong>{review.usuario}</strong>
              <div className="review__date">
                {review.fecha
                  ?.toDate()
                  .toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
            </div>
            <span className="stars" role="img" aria-label={`${review.puntuacion} de 5 estrellas`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={14}
                  fill={star <= review.puntuacion ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              ))}
            </span>
            <div className="actions">
              <button
                className="action action--delete"
                aria-label="Eliminar reseña"
                title="Eliminar"
                onClick={() => remove(review)}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
          <p className="entry__text">{review.comentario}</p>
        </article>
      ))}
    </section>
  );
}
