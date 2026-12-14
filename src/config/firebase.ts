import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyB_2kZREvwbwQ_6WXrvdrUFURIbXmQNps0',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'fretcheat-c33f9.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'fretcheat-c33f9',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:275998453275:web:69b6e8db9f7fd0c03dd2be',
};

const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(firebaseApp);
export const googleAuthProvider = new GoogleAuthProvider();
