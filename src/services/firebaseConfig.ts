import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

let appInstance: FirebaseApp | null = null;
let firestoreInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;

/**
 * Retorna true quando as variáveis VITE_FIREBASE_* estão configuradas no .env.
 * Caso contrário, o sistema utiliza automaticamente o driver LocalStorage com dados iniciais.
 */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.apiKey.trim().length > 0 &&
      firebaseConfig.projectId &&
      firebaseConfig.projectId.trim().length > 0
  );
}

export function getFirebaseClients(): {
  app: FirebaseApp;
  db: Firestore;
  storage: FirebaseStorage;
} {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Credenciais do Firebase não configuradas. Defina VITE_FIREBASE_* no arquivo .env.'
    );
  }

  if (!appInstance) {
    appInstance =
      getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!firestoreInstance) {
    firestoreInstance = getFirestore(appInstance);
  }
  if (!storageInstance) {
    storageInstance = getStorage(appInstance);
  }

  return {
    app: appInstance,
    db: firestoreInstance,
    storage: storageInstance,
  };
}
