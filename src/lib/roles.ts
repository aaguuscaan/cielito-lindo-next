// La base de Firebase la comparten este sitio (Next.js) y el sitio original en HTML.
// Este sitio guarda el rol en `rol` ('guest' | 'admin') y el HTML en `role` ('client' | 'admin').
// Un usuario es administrador si cualquiera de los dos campos dice 'admin'.
// Las reglas de firestore.rules y storage.rules siguen el mismo criterio.

export function isAdminRecord(data: unknown): boolean {
  if (typeof data !== 'object' || data === null) return false;
  const record = data as { rol?: unknown; role?: unknown };
  return record.rol === 'admin' || record.role === 'admin';
}
