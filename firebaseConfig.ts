// firebaseConfig.ts
import { initializeApp } from 'firebase/app';
import { initializeAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCx8R4Fcrn1-FAYNqgUHs999NAS1ISOFfU',
  authDomain: 'gerentepro-5cc5d.firebaseapp.com',
  projectId: 'gerentepro-5cc5d',
  storageBucket: 'gerentepro-5cc5d.firebasestorage.app',
  messagingSenderId: '795491929339',
  appId: '1:795491929339:web:c4e888775be72df42ef45e',
};

// Inicializa o app
export const app = initializeApp(firebaseConfig);

// Inicializa o auth com persistência compatível (como você já fez)
export const auth = initializeAuth(app);

// Inicializa o Firestore com cache local
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache(),
});
