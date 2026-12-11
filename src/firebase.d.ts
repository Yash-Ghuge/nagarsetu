import type { FirebaseApp } from 'firebase/app';
import type { Analytics } from 'firebase/analytics';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import type { FirebaseStorage } from 'firebase/storage';

export const auth: Auth;
export const db: Firestore;
export const storage: FirebaseStorage;
export const analyticsPromise: Promise<Analytics | null>;
declare const app: FirebaseApp;
export default app;
