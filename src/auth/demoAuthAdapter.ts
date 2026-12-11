import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { DEMO_ACCOUNTS } from './demoCredentials';
import type { AuthAdapter, AuthResult, AuthSession, AuthUser, LoginCredentials } from './types';

const SESSION_STORAGE_KEY = 'nagar_setu_auth_session_v1';
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildSession(user: AuthUser, provider: 'demo' | 'firebase' = 'demo'): AuthSession {
  const now = Date.now();
  return {
    user,
    token: `${provider}_${user.id}_${now.toString(36)}`,
    issuedAt: now,
    expiresAt: now + SESSION_TTL_MS,
    provider,
  };
}

function saveSession(session: AuthSession): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function isValidSessionShape(value: unknown): value is AuthSession {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<AuthSession>;
  return Boolean(
    s.user &&
      typeof s.user.id === 'string' &&
      typeof s.user.email === 'string' &&
      typeof s.user.role === 'string' &&
      typeof s.token === 'string' &&
      typeof s.expiresAt === 'number'
  );
}

/**
 * Attempts to sign in to Firebase Auth so Firestore Security Rules receive a valid
 * `request.auth` token. Silently falls back if the demo user does not exist in
 * Firebase Authentication yet.
 */
async function tryFirebaseSignIn(email: string, password: string): Promise<boolean> {
  try {
    await signInWithEmailAndPassword(auth, email, password);
    return true;
  } catch {
    return false;
  }
}

export const demoAuthAdapter: AuthAdapter = {
  async loginWithCredentials(credentials: LoginCredentials): Promise<AuthResult> {
    const email = credentials.email.trim().toLowerCase();
    const password = credentials.password;

    if (!email) {
      return { ok: false, field: 'email', error: 'Official email address is required.' };
    }
    if (!EMAIL_REGEX.test(email)) {
      return { ok: false, field: 'email', error: 'Enter a valid official email address.' };
    }
    if (!password) {
      return { ok: false, field: 'password', error: 'Password is required.' };
    }
    if (password.length < 6) {
      return { ok: false, field: 'password', error: 'Password must be at least 6 characters.' };
    }

    const account = DEMO_ACCOUNTS.find((acc) => acc.email.toLowerCase() === email);
    if (!account || account.password !== password) {
      // Allow real Firebase Auth accounts if they exist in Firebase Console
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const firebaseUser: AuthUser = {
          id: cred.user.uid,
          name: cred.user.displayName || email.split('@')[0],
          email: cred.user.email || email,
          role: 'super_admin',
          roleLabel: 'Authority User (Firebase Auth)',
          departmentId: null,
          departmentName: 'All Municipal Departments',
          badgeId: cred.user.uid.slice(0, 8).toUpperCase(),
          avatarInitials: (cred.user.displayName || email).slice(0, 2).toUpperCase(),
        };
        const session = buildSession(firebaseUser, 'firebase');
        saveSession(session);
        return { ok: true, session };
      } catch {
        return {
          ok: false,
          field: 'general',
          error: 'Invalid email or password. Use one of the demo credentials or one-click logins.',
        };
      }
    }

    const fbSignedIn = await tryFirebaseSignIn(account.email, account.password);
    const session = buildSession(account.user, fbSignedIn ? 'firebase' : 'demo');
    saveSession(session);
    return { ok: true, session };
  },

  async loginWithDemoAccount(accountId: string): Promise<AuthResult> {
    const account = DEMO_ACCOUNTS.find((acc) => acc.id === accountId);
    if (!account) {
      return { ok: false, field: 'general', error: 'Selected demo account was not found.' };
    }

    const fbSignedIn = await tryFirebaseSignIn(account.email, account.password);
    const session = buildSession(account.user, fbSignedIn ? 'firebase' : 'demo');
    saveSession(session);
    return { ok: true, session };
  },

  async logout(): Promise<void> {
    clearSession();
    try {
      await signOut(auth);
    } catch {
      // Ignore Firebase sign-out errors if no active Firebase session
    }
  },

  async getSession(): Promise<AuthSession | null> {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;

      const parsed: unknown = JSON.parse(raw);
      if (!isValidSessionShape(parsed)) {
        clearSession();
        return null;
      }

      if (Date.now() >= parsed.expiresAt) {
        clearSession();
        return null;
      }

      return parsed;
    } catch {
      clearSession();
      return null;
    }
  },
};
