import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authService } from './authService';
import {
  canAccessComplaint,
  getAccessibleDepartmentIds,
  hasAnyPermission,
  hasPermission,
} from './rbac';
import type {
  AuthResult,
  AuthSession,
  AuthUser,
  DepartmentId,
  LoginCredentials,
  Permission,
} from './types';

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  accessibleDepartments: DepartmentId[];
  loginWithCredentials: (credentials: LoginCredentials) => Promise<AuthResult>;
  loginWithDemoAccount: (accountId: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  can: (permission: Permission) => boolean;
  canAny: (permissions: Permission[]) => boolean;
  canViewDepartmentComplaint: (departmentId: DepartmentId) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authService
      .getSession()
      .then((restored) => {
        if (active) {
          setSession(restored);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const loginWithCredentials = useCallback(async (credentials: LoginCredentials) => {
    const result = await authService.loginWithCredentials(credentials);
    if (result.ok) {
      setSession(result.session);
    }
    return result;
  }, []);

  const loginWithDemoAccount = useCallback(async (accountId: string) => {
    if (!authService.loginWithDemoAccount) {
      return {
        ok: false as const,
        field: 'general' as const,
        error: 'One-click demo login is not enabled for the active auth provider.',
      };
    }
    const result = await authService.loginWithDemoAccount(accountId);
    if (result.ok) {
      setSession(result.session);
    }
    return result;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
  }, []);

  const user = session?.user ?? null;

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      accessibleDepartments: getAccessibleDepartmentIds(user),
      loginWithCredentials,
      loginWithDemoAccount,
      logout,
      can: (permission) => hasPermission(user, permission),
      canAny: (permissions) => hasAnyPermission(user, permissions),
      canViewDepartmentComplaint: (departmentId) => canAccessComplaint(user, departmentId),
    }),
    [session, user, isLoading, loginWithCredentials, loginWithDemoAccount, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
