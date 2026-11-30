'use client';

import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import type { Booking, Cabin, CabinImage, Review } from '@/types';

// ── Sitio público ──

export async function getCabin(): Promise<Cabin> {
  const snapshot = await getDoc(doc(db, 'cabins', 'cielito-lindo'));
  return snapshot.data() ?? {};
}

export async function getReviews(): Promise<Review[]> {
  const snapshot = await getDocs(query(collection(db, 'reviews'), orderBy('fecha', 'desc'), limit(10)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Review);
}

/** Noches ocupadas ('YYYY-MM-DD'). Las da el servidor, sin datos personales de otras reservas. */
export async function getBlockedDates(): Promise<string[]> {
  const response = await fetch('/api/bookings', { cache: 'no-store' });
  if (!response.ok) throw new Error('No se pudieron cargar las fechas ocupadas');
  const data: { fechasOcupadas: string[] } = await response.json();
  return data.fechasOcupadas;
}

export const createContactMessage = (data: Record<string, string>) =>
  addDoc(collection(db, 'contactMessages'), { ...data, fecha: serverTimestamp(), leido: false });

// ── Panel de administración ──

export async function getAllBookings(): Promise<Booking[]> {
  const snapshot = await getDocs(query(collection(db, 'bookings'), orderBy('fechaIngreso', 'desc')));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Booking);
}

export const updateBookingStatus = (id: string, estado: Booking['estado']) =>
  updateDoc(doc(db, 'bookings', id), { estado });

export const deleteBooking = (id: string) => deleteDoc(doc(db, 'bookings', id));

export async function getAllReviews(): Promise<Review[]> {
  const snapshot = await getDocs(query(collection(db, 'reviews'), orderBy('fecha', 'desc')));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Review);
}

export const deleteReview = (id: string) => deleteDoc(doc(db, 'reviews', id));

export const updateCabinContent = (data: Pick<Cabin, 'preciosPorPersonas' | 'descripcion'>) =>
  setDoc(doc(db, 'cabins', 'cielito-lindo'), data, { merge: true });

export const addCabinImage = (image: CabinImage) =>
  setDoc(doc(db, 'cabins', 'cielito-lindo'), { imagenes: arrayUnion(image) }, { merge: true });

export const removeCabinImage = (image: CabinImage) =>
  updateDoc(doc(db, 'cabins', 'cielito-lindo'), { imagenes: arrayRemove(image) });
