'use client';

import { FormEvent, useState } from 'react';
import { updateCabinContent } from '@/lib/firestore';
import { GUEST_COUNTS, resolvePrices } from '@/lib/booking-rules';
import { showToast } from '@/components/ui/Toaster';
import { invalidateCabin } from '@/hooks/useCabin';
import { money } from '@/lib/site';
import { ACTION_ERROR } from './shared';
import type { Cabin } from '@/types';

interface Props {
  cabin: Cabin;
  onChange: (cabin: Cabin) => void;
}

export function SettingsPanel({ cabin, onChange }: Props) {
  // Precio por noche según cantidad de personas, como texto mientras se edita: { 1: '100000', ... }
  const [prices, setPrices] = useState<Record<number, string>>(() => {
    const table = resolvePrices(cabin.preciosPorPersonas);
    return Object.fromEntries(GUEST_COUNTS.map((guests) => [guests, String(table[guests])]));
  });
  const [description, setDescription] = useState(cabin.descripcion ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError('');

    // Todos los precios tienen que ser números enteros mayores a 0.
    const preciosPorPersonas: Record<string, number> = {};
    for (const guests of GUEST_COUNTS) {
      const value = Number(prices[guests]);
      if (!Number.isInteger(value) || value <= 0) {
        setError(
          `Revisá el precio para ${guests} ${guests === 1 ? 'persona' : 'personas'}: tiene que ser un número entero mayor a 0.`,
        );
        return;
      }
      preciosPorPersonas[guests] = value;
    }

    // Aviso si un precio parece mal tipeado (por ejemplo, un cero de menos).
    for (const guests of GUEST_COUNTS.slice(1)) {
      const current = preciosPorPersonas[guests];
      const previous = preciosPorPersonas[guests - 1];
      if (current < previous / 2) {
        const ok = confirm(
          `El precio para ${guests} personas (${money(current)}) es mucho menor que el de ${guests - 1} ` +
            `(${money(previous)}). ¿Guardar igual?`,
        );
        if (!ok) return;
        break;
      }
    }

    setSaving(true);
    try {
      const descripcion = description.trim();
      await updateCabinContent({ preciosPorPersonas, descripcion });
      onChange({ ...cabin, preciosPorPersonas, descripcion });
      invalidateCabin();
      showToast('Cambios guardados. Ya se ven en la página.', 'success');
    } catch {
      showToast(ACTION_ERROR, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-grid" onSubmit={save} noValidate>
      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Precio por noche</h2>
        </div>
        <p className="panel__hint">
          Según la cantidad de personas. El servidor usa esta tabla para calcular el total de cada reserva.
        </p>
        <div className="form-row">
          {GUEST_COUNTS.map((guests) => (
            <label className="field" key={guests}>
              <span className="field__label">
                {guests} {guests === 1 ? 'persona' : 'personas'}
              </span>
              <span className="price-input">
                <input
                  className="input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  required
                  value={prices[guests] ?? ''}
                  onChange={(event) => setPrices((current) => ({ ...current, [guests]: event.target.value }))}
                />
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Descripción de la cabaña</h2>
        </div>
        <p className="panel__hint">
          Aparece en la sección “Sobre la cabaña”. Si la dejás vacía se muestra el texto original.
        </p>
        <label className="field">
          <span className="visually-hidden">Descripción</span>
          <textarea
            className="input"
            rows={6}
            maxLength={1200}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Una cabaña de montaña en Villa Yacanto…"
          />
        </label>
      </section>

      <div>
        <button className="btn btn--dark" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
        {error && (
          <p className="form-message form-message--error" role="alert">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
