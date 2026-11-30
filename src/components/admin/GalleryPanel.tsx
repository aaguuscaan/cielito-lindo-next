'use client';

import Image from 'next/image';
import { DragEvent, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { addCabinImage, normalizeImages, removeCabinImage, type GalleryImage } from '@/lib/firestore';
import { deleteCabinImage, uploadCabinImage, validateImageFile } from '@/lib/storage';
import { showToast } from '@/components/ui/Toaster';
import { ACTION_ERROR } from './shared';
import type { Cabin } from '@/types';

interface Props {
  cabin: Cabin;
  onChange: (cabin: Cabin) => void;
}

export function GalleryPanel({ cabin, onChange }: Props) {
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const images = normalizeImages(cabin.imagenes);

  async function upload(files: FileList | null) {
    const list = Array.from(files ?? []);
    if (list.length === 0) return;
    let current = cabin;
    for (const file of list) {
      const problem = validateImageFile(file);
      if (problem) {
        showToast(`${file.name}: ${problem}`, 'error');
        continue;
      }
      try {
        setProgress(0);
        const image = await uploadCabinImage(file, setProgress);
        await addCabinImage(image);
        current = { ...current, imagenes: [...(current.imagenes ?? []), image] };
        onChange(current);
        showToast('Foto agregada a la galería.', 'success');
      } catch {
        showToast(`No se pudo subir ${file.name}. ${ACTION_ERROR}`, 'error');
      }
    }
    setProgress(null);
  }

  async function remove(image: GalleryImage) {
    if (!confirm('¿Sacar esta foto de la galería? Se borra definitivamente.')) return;
    try {
      await removeCabinImage(image.stored);
    } catch {
      showToast(ACTION_ERROR, 'error');
      return;
    }
    onChange({ ...cabin, imagenes: (cabin.imagenes ?? []).filter((item) => item !== image.stored) });
    showToast('Foto eliminada.', 'success');
    // La foto ya no se muestra; si falla el borrado del archivo solo queda ocupando lugar en Storage.
    deleteCabinImage(image.path).catch((error) =>
      console.warn('No se pudo borrar el archivo de Storage', error),
    );
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    upload(event.dataTransfer.files);
  }

  return (
    <section className="panel">
      <p className="panel__hint">
        Las fotos que subas se suman a la galería de la página, después de las fotos fijas. JPG, PNG o WEBP de
        hasta 10 MB.
      </p>
      <label
        className={`upload ${dragging ? 'upload--drag' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          type="file"
          accept="image/*"
          multiple
          className="visually-hidden"
          disabled={progress !== null}
          onChange={(event) => {
            upload(event.target.files);
            event.target.value = '';
          }}
        />
        <ImagePlus size={30} strokeWidth={1.4} aria-hidden="true" />
        <strong>{progress !== null ? `Subiendo… ${progress}%` : 'Elegí o arrastrá fotos'}</strong>
        <span>Podés subir varias a la vez</span>
      </label>
      {progress !== null && (
        <div
          className="progress"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div style={{ width: `${progress}%` }} />
        </div>
      )}

      {images.length === 0 ? (
        <p className="panel__hint" style={{ marginTop: '1.4rem' }}>
          Todavía no subiste fotos. La página muestra las fotos fijas del sitio.
        </p>
      ) : (
        <div className="thumbs">
          {images.map((image, index) => (
            <div className="thumb" key={image.url}>
              <Image src={image.url} alt={`Foto subida ${index + 1}`} fill sizes="200px" />
              {typeof image.stored === 'string' && (
                <span className="thumb__tag">Subida desde el sitio HTML</span>
              )}
              <button
                className="action action--delete"
                aria-label="Eliminar foto"
                title="Eliminar"
                onClick={() => remove(image)}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
