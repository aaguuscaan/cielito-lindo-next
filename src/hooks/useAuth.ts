'use client';

import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { auth } from '@/lib/firebase';
import { checkIsAdmin } from '@/lib/firestore';

/** Usuario logueado (null si no hay sesión). `loading` es true hasta que Firebase responde. */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(
    () =>
      onAuthStateChanged(auth, (value) => {
        setUser(value);
        setLoading(false);
      }),
    [],
  );
  return { user, loading };
}

/**
 * Si el usuario es administrador. `checking` es true mientras se consulta Firestore.
 * Se guarda para qué usuario se comprobó, así no queda "admin" de una sesión anterior.
 */
export function useIsAdmin(user: User | null) {
  const [result, setResult] = useState<{ uid: string; isAdmin: boolean } | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    checkIsAdmin(user.uid)
      .catch(() => false)
      .then((isAdmin) => {
        if (!cancelled) setResult({ uid: user.uid, isAdmin });
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const checked = !!user && result?.uid === user.uid;
  return { isAdmin: checked && result?.isAdmin === true, checking: !!user && !checked };
}
