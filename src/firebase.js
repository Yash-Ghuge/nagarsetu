import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyBVRD_8bCOsEt1_368MykxSm16T02qfiVg',
  authDomain: 'nagar-setu-abeae.firebaseapp.com',
  projectId: 'nagar-setu-abeae',
  storageBucket: 'nagar-setu-abeae.firebasestorage.app',
  messagingSenderId: '33358913807',
  appId: '1:33358913807:web:f067b4a8aac9b1bd711e7a',
  measurementId: 'G-84FQVRR6Z5',
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export const analyticsPromise =
  typeof window !== 'undefined'
    ? isSupported().then((supported) => (supported ? getAnalytics(app) : null))
    : Promise.resolve(null);

export default app;
