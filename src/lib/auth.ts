'use client';

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export const login = (email: string, password: string) => signInWithEmailAndPassword(auth, email, password);

export async function register(nombre: string, email: string, telefono: string, password: string) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName: nombre });
  // Todo usuario nuevo arranca como 'guest'. Las reglas de Firestore impiden crear otro rol.
  await setDoc(doc(db, 'users', credential.user.uid), {
    nombre,
    email,
    telefono,
    rol: 'guest',
    creadoEn: serverTimestamp(),
  });
  return credential;
}

export async function loginWithGoogle() {
  const credential = await signInWithPopup(auth, new GoogleAuthProvider());
  const { uid, displayName, email } = credential.user;
  const userRef = doc(db, 'users', uid);
  const snapshot = await getDoc(userRef);

  if (snapshot.exists()) {
    // Usuario que ya existía: solo se actualizan nombre y email.
    // El rol NO se toca, así un admin que entra con Google sigue siendo admin.
    await setDoc(userRef, { nombre: displayName ?? '', email: email ?? '' }, { merge: true });
  } else {
    // Primera vez que entra: se crea el documento con rol 'guest'.
    await setDoc(userRef, {
      nombre: displayName ?? '',
      email: email ?? '',
      rol: 'guest',
      creadoEn: serverTimestamp(),
    });
  }
  return credential;
}

export const logout = () => signOut(auth);
