import { useEffect, useState } from 'react';
import type React from 'react';
import {
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { DEMO_MODE, auth, db } from '../firebase';
import type { View } from '../types';

// Token iniziale iniettato dall'ambiente (se presente)
declare const __initial_auth_token: string | undefined;

export type AdminRole = 'completo' | 'ordini';

/**
 * Un utente è admin solo se esiste il documento /admins/{uid} (vedi firestore.rules).
 * Restituisce il suo ruolo, oppure null se non è admin.
 */
async function getAdminRole(u: User | null): Promise<AdminRole | null> {
  if (!u || u.isAnonymous || !db) return null;
  try {
    const snap = await getDoc(doc(db, 'admins', u.uid));
    if (!snap.exists()) return null;
    return (snap.data().ruolo ?? 'completo') === 'completo' ? 'completo' : 'ordini';
  } catch (err) {
    console.warn("Admin check error:", err);
    return null;
  }
}

/**
 * Gestisce utente Firebase, stato di autenticazione admin e il modal di login.
 * `setCurrentView` serve per portare l'utente nel pannello dopo il login
 * e riportarlo al negozio dopo il logout.
 */
export function useAdminAuth(setCurrentView: (view: View) => void) {
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const isAdminAuthenticated = adminRole !== null;
  const [isAdminPasswordModalOpen, setIsAdminPasswordModalOpen] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminPasswordError, setAdminPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const handleOpenAdmin = () => {
    if (DEMO_MODE) {
      // Demo locale: admin completo senza password (niente Firebase)
      setAdminRole('completo');
      setCurrentView('admin');
    } else if (isAdminAuthenticated) {
      setCurrentView('admin');
    } else {
      setAdminPasswordError('');
      setIsAdminPasswordModalOpen(true);
    }
  };

  const handleAdminPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      setAdminPasswordError('Servizio Firebase non pronto. Riprova tra poco.');
      return;
    }

    setIsLoggingIn(true);
    setAdminPasswordError('');

    try {
      const cred = await signInWithEmailAndPassword(auth, adminEmailInput, adminPasswordInput);
      const loggedRole = await getAdminRole(cred.user);
      if (!loggedRole) {
        await signOut(auth);
        setAdminPasswordError('Questo account non è autorizzato come admin.');
        return;
      }
      setAdminRole(loggedRole);
      setIsAdminPasswordModalOpen(false);
      setCurrentView('admin');
      setAdminPasswordInput('');
    } catch (err: any) {
      console.error("Login error:", err);
      setAdminPasswordError('Credenziali non valide! Verifica Email e Password.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAdminLogout = async () => {
    if (auth) await signOut(auth);
    setAdminRole(null);
    setCurrentView('shop');
  };

  useEffect(() => {
    if (!auth) return;
    // I clienti NON fanno accesso: niente login anonimo. Firebase limita i nuovi
    // accessi anonimi per indirizzo IP, e a scuola tutti escono dallo stesso IP:
    // superato il limite, gli ordini venivano rifiutati. Solo gli admin fanno login.
    if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
      signInWithCustomToken(auth, __initial_auth_token).catch(err => console.error("Auth error:", err));
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser: User | null) => {
      setUser(currentUser);
      setAdminRole(await getAdminRole(currentUser));
    });

    return () => unsubscribe();
  }, []);

  return {
    user,
    isAdminAuthenticated,
    isFullAdmin: adminRole === 'completo',
    isAdminPasswordModalOpen,
    setIsAdminPasswordModalOpen,
    adminEmailInput,
    setAdminEmailInput,
    adminPasswordInput,
    setAdminPasswordInput,
    adminPasswordError,
    setAdminPasswordError,
    showPassword,
    setShowPassword,
    isLoggingIn,
    handleOpenAdmin,
    handleAdminPasswordSubmit,
    handleAdminLogout,
  };
}
