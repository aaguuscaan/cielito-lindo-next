'use client';

import {
  Timestamp,
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { isAdminRecord } from './roles';
import { dateFromKey } from './booking-rules';
import type {
  Booking,
  BookingStatus,
  Cabin,
  CabinImage,
  ContactMessage,
  Review,
  StoredCabinImage,
} from '@/types';

const CABIN_DOC = () => doc(db, 'cabins', 'cielito-lindo');

// ── Usuarios ──

/** true si el usuario tiene rol de administrador (en `rol` o en `role`). */
export async function checkIsAdmin(uid: string): Promise<boolean> {
  const snapshot = await getDoc(doc(db, 'users', uid));
  return isAdminRecord(snapshot.data());
}

// ── Cabaña ──

export async function getCabin(): Promise<Cabin> {
  const snapshot = await getDoc(CABIN_DOC());
  return snapshot.data() ?? {};
}

/** Imagen lista para mostrar, sin importar con qué panel (Next o HTML) ni dónde se subió. */
export interface GalleryImage {
  url: string;
  /** Foto en Cloudinary. */
  publicId?: string;
  /** Foto en Firebase Storage (las primeras, o las del sitio HTML). */
  path?: string;
  /** El valor exacto guardado en Firestore, necesario para poder borrarlo. */
  stored: StoredCabinImage;
}

/** Saca la ruta de Storage de una URL de descarga de Firebase (…/o/gallery%2Ffoto.jpg?alt=…). */
function pathFromUrl(url: string): string {
  const match = url.match(/\/o\/([^?]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export function normalizeImages(images: StoredCabinImage[] | undefined): GalleryImage[] {
  return (
    (images ?? [])
      .map((stored) =>
        typeof stored === 'string'
          ? { url: stored, path: pathFromUrl(stored) || undefined, stored }
          : { url: stored.url, publicId: stored.publicId, path: stored.path, stored },
      )
      // El sitio HTML guardó también rutas propias ('img/cabins1.jpg'): son las mismas fotos
      // fijas que ya muestra esta página, así que solo se usan las que tienen URL completa.
      .filter((image) => /^https:\/\//.test(image.url))
  );
}

export const updateCabinContent = (data: Pick<Cabin, 'preciosPorPersonas' | 'descripcion'>) =>
  setDoc(CABIN_DOC(), data, { merge: true });

export const addCabinImage = (image: CabinImage) =>
  setDoc(CABIN_DOC(), { imagenes: arrayUnion(image) }, { merge: true });

export const removeCabinImage = (image: StoredCabinImage) =>
  updateDoc(CABIN_DOC(), { imagenes: arrayRemove(image) });

// ── Reservas ──

/** Noches ocupadas ('YYYY-MM-DD'). Las da el servidor, sin datos personales de otras reservas. */
export async function getBlockedDates(): Promise<string[]> {
  const response = await fetch('/api/bookings', { cache: 'no-store' });
  if (!response.ok) throw new Error('No se pudieron cargar las fechas ocupadas');
  const data: { fechasOcupadas: string[] } = await response.json();
  return data.fechasOcupadas;
}

/** Reservas del huésped logueado (las reglas solo le dejan leer las suyas). */
export async function getMyBookings(uid: string): Promise<Booking[]> {
  const snapshot = await getDocs(query(collection(db, 'bookings'), where('userId', '==', uid)));
  return snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }) as Booking)
    .sort((a, b) => b.fechaIngreso.toMillis() - a.fechaIngreso.toMillis());
}

export async function getAllBookings(): Promise<Booking[]> {
  const snapshot = await getDocs(query(collection(db, 'bookings'), orderBy('fechaIngreso', 'desc')));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Booking);
}

export const updateBookingStatus = (id: string, estado: BookingStatus) =>
  updateDoc(doc(db, 'bookings', id), { estado });

export const deleteBooking = (id: string) => deleteDoc(doc(db, 'bookings', id));

/**
 * Bloquea fechas desde el panel (mantenimiento, uso propio, reservas por otro medio).
 * Se guarda como una reserva confirmada con esBloqueo: true, igual que en el sitio HTML,
 * así el calendario de los dos sitios la toma como ocupada.
 */
export async function blockDates(fechaInicio: string, fechaFin: string, motivo: string) {
  const ref = await addDoc(collection(db, 'bookings'), {
    userId: 'admin-block',
    userName: 'Bloqueado',
    userEmail: '',
    telefono: '',
    fechaIngreso: Timestamp.fromDate(dateFromKey(fechaInicio)),
    fechaSalida: Timestamp.fromDate(dateFromKey(fechaFin)),
    cantidadPersonas: 0,
    precioTotal: 0,
    notas: motivo.trim() || 'Bloqueo manual',
    estado: 'confirmada',
    esBloqueo: true,
    creadoEn: serverTimestamp(),
    cabinId: 'cielito-lindo',
  });
  return ref.id;
}

// ── Reseñas ──

export async function getReviews(max = 12): Promise<Review[]> {
  const snapshot = await getDocs(query(collection(db, 'reviews'), orderBy('fecha', 'desc'), limit(max)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Review);
}

export async function getAllReviews(): Promise<Review[]> {
  const snapshot = await getDocs(query(collection(db, 'reviews'), orderBy('fecha', 'desc')));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Review);
}

export const createReview = (data: {
  userId: string;
  usuario: string;
  comentario: string;
  puntuacion: number;
}) => addDoc(collection(db, 'reviews'), { ...data, fecha: serverTimestamp() });

export const deleteReview = (id: string) => deleteDoc(doc(db, 'reviews', id));

// ── Mensajes de contacto ──

export const createContactMessage = (data: {
  nombre: string;
  email: string;
  telefono: string;
  mensaje: string;
}) => addDoc(collection(db, 'contactMessages'), { ...data, fecha: serverTimestamp(), leido: false });

export async function getContactMessages(): Promise<ContactMessage[]> {
  const snapshot = await getDocs(query(collection(db, 'contactMessages'), orderBy('fecha', 'desc')));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as ContactMessage);
}

export const markMessageRead = (id: string, leido: boolean) =>
  updateDoc(doc(db, 'contactMessages', id), { leido });

export const deleteContactMessage = (id: string) => deleteDoc(doc(db, 'contactMessages', id));

// ── Estadísticas ──

export async function countUsers(): Promise<number> {
  const snapshot = await getCountFromServer(collection(db, 'users'));
  return snapshot.data().count;
}
