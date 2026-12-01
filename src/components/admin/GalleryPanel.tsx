'use client';

import Image from 'next/image';
import { DragEvent, useState } from 'react';
import type { User } from 'firebase/auth';
import { ImagePlus, Trash2 } from 'lucide-react';
import { addCabinImage, normalizeImages, removeCabinImage, type GalleryImage } from '@/lib/firestore';
import {
  cloudinaryEnabled,
  deleteFromCloudinary,
  uploadToCloudinary,
  validateImageFile,
} from '@/lib/cloudinary';
import { deleteCabinImage } from '@/lib/storage';
import { showToast } from '@/components/ui/Toaster';
import { invalidateCabin } from '@/hooks/useCabin';
import { ACTION_ERROR } from './shared';
import type { Cabin } from '@/types';

interface Props {
  cabin: Cabin;
  user: User;
  onChange: (cabin: Cabin) => void;
}

const message = (error: unknown) => (error instanceof Error && error.message) || ACTION_ERROR;

export function GalleryPanel({ cabin, user, onChange }: Props) {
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
        const image = await uploadToCloudinary(file, user, setProgress);
        await addCabinImage(image);
        current = { ...current, imagenes: [...(current.imagenes ?? []), image] };
        onChange(current);
        invalidateCabin();
        showToast('Foto agregada a la galería.', 'success');
      } catch (error) {
        showToast(`${file.name}: ${message(error)}`, 'error');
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
    invalidateCabin();
    showToast('Foto eliminada.', 'success');
    // La foto ya no se muestra; si falla el borrado del archivo solo queda ocupando lugar.
    const deleteFile = image.publicId
      ? deleteFromCloudinary(image.publicId, user)
      : image.path
        ? deleteCabinImage(image.path)
        : Promise.resolve();
    deleteFile.catch((error) => console.warn('No se pudo borrar el archivo de la foto', error));
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (cloudinaryEnabled) upload(event.dataTransfer.files);
  }

  return (
    <section className="panel">
      <p className="panel__hint">
        Las fotos que subas se suman a la galería de la página, después de las fotos fijas. JPG, PNG o WEBP de
        hasta 10 MB. Se guardan en Cloudinary.
      </p>

      {!cloudinaryEnabled ? (
        <p className="form-message form-message--info">
          Para subir fotos falta configurar Cloudinary: cargá las variables{' '}
          <code>NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code> y{' '}
          <code>CLOUDINARY_API_SECRET</code> en Vercel (ver README).
        </p>
      ) : (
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
      )}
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
