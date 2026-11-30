// Datos de contacto y de la cabaña, en un solo lugar.
// Si cambia el teléfono o el mail, se cambia acá y se actualiza todo el sitio.

export const SITE = {
  name: 'Cielito Lindo',
  tagline: 'Villa Yacanto, Córdoba, Argentina',
  description:
    'Cabaña para hasta 6 personas en Villa Yacanto, Sierras de Córdoba. Vista a las sierras, pileta privada, parrilla y reserva online.',
  email: 'cielitolindoyacanto@gmail.com',
  /** Número de WhatsApp en formato internacional, sin "+" ni espacios. */
  whatsapp: '5491165483333',
  whatsappDisplay: '+54 9 11 6548-3333',
  address: 'Villa Yacanto, Córdoba, Argentina',
  mapQuery: 'Villa Yacanto, Córdoba, Argentina',
  maxGuests: 6,
} as const;

/** Link de WhatsApp con un mensaje ya escrito. */
export function whatsappLink(message: string): string {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}

/** Formatea un monto en pesos argentinos: 100000 → "$100.000". */
export const money = (value: number) => `$${value.toLocaleString('es-AR')}`;
