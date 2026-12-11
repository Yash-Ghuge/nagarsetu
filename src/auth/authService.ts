import { demoAuthAdapter } from './demoAuthAdapter';
import type { AuthAdapter } from './types';

/**
 * Centralized authentication adapter.
 * When Firebase Auth is integrated later, replace `demoAuthAdapter` with
 * `firebaseAuthAdapter` implementing the same `AuthAdapter` contract.
 */
export const authService: AuthAdapter = demoAuthAdapter;
