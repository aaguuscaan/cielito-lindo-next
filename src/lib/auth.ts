'use client';

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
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

export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);

export const logout = () => signOut(auth);

/** Traduce los errores de Firebase Auth/Firestore a un mensaje claro en castellano. */
export function authErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'El email o la contraseña no son correctos.';
    case 'auth/invalid-email':
      return 'El email no es válido.';
    case 'auth/email-already-in-use':
      return 'Ya hay una cuenta con ese email. Probá ingresar o entrar con Google.';
    case 'auth/weak-password':
      return 'La contraseña tiene que tener al menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Hubo demasiados intentos. Esperá unos minutos y probá de nuevo.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Se cerró la ventana de Google antes de terminar.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana de Google. Permití las ventanas emergentes para este sitio.';
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado en Firebase (Authentication → Configuración → Dominios autorizados).';
    case 'auth/operation-not-allowed':
      return 'Este método de inicio de sesión no está activado en Firebase.';
    case 'auth/network-request-failed':
      return 'No hay conexión. Probá de nuevo.';
    case 'permission-denied':
      return 'Firebase no dejó guardar tus datos. Revisá que las reglas de Firestore estén publicadas.';
    default:
      return `No se pudo completar la operación${code ? ` (${code})` : ''}. Intentá nuevamente.`;
  }
}
