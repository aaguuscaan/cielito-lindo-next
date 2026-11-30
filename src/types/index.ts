import type { Timestamp } from 'firebase/firestore';

export type BookingStatus = 'pendiente' | 'confirmada' | 'cancelada';

export interface Booking {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  telefono: string;
  fechaIngreso: Timestamp;
  fechaSalida: Timestamp;
  cantidadPersonas: number;
  precioTotal: number;
  notas: string;
  estado: BookingStatus;
  creadoEn?: Timestamp;
  /** true cuando no es una reserva sino un bloqueo de fechas hecho por el admin. */
  esBloqueo?: boolean;
}

export interface Review {
  id: string;
  userId?: string;
  usuario: string;
  comentario: string;
  puntuacion: number;
  fecha?: Timestamp;
}

export interface ContactMessage {
  id: string;
  nombre: string;
  email: string;
  telefono?: string;
  mensaje: string;
  fecha?: Timestamp;
  leido: boolean;
}

/**
 * Imagen de la galería como la guarda el panel de Next.
 * Las nuevas están en Cloudinary (`publicId`); las primeras se subieron a Firebase Storage (`path`).
 */
export interface CabinImage {
  url: string;
  publicId?: string;
  path?: string;
}

/**
 * Imagen tal como está guardada en Firestore. El panel de Next guarda un objeto;
 * el panel del sitio HTML guarda solo la URL como texto. Se aceptan los dos formatos.
 */
export type StoredCabinImage = CabinImage | string;

export interface Cabin {
  /** Precio por noche según cantidad de personas: { "1": 100000, "2": 100000, ... } */
  preciosPorPersonas?: Record<string, number>;
  descripcion?: string;
  imagenes?: StoredCabinImage[];
}
