import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase Config del progetto felpescarti-as26-27
const firebaseConfig = {
  apiKey: "AIzaSyBWM8Ik7WWlYjn7XRW5hQnKptm4OrBVszo",
  authDomain: "felpescarti-as26-27.firebaseapp.com",
  projectId: "felpescarti-as26-27",
  storageBucket: "felpescarti-as26-27.firebasestorage.app",
  messagingSenderId: "730372682315",
  appId: "1:730372682315:web:256c227f461b1cc5b713ce",
  measurementId: "G-7QZSSME7VB"
};

/**
 * Modalità demo: SOLO in locale (npm run dev), aprendo http://localhost:5173/?demo=1.
 * Non si collega a Firebase: prodotti e ordini di esempio restano in memoria,
 * il pannello admin si apre senza password e niente viene salvato sui dati veri.
 * Nel sito pubblicato (build) non esiste.
 */
export const DEMO_MODE =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('demo');

let app: any, auth: any, db: any;

if (!DEMO_MODE) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    console.warn("Firebase config error, using memory fallback mode:", err);
  }
}

export { auth, db };
