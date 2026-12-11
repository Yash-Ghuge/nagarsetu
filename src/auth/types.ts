export type RoleId = 'super_admin' | 'department_officer';

export type DepartmentId = 'road' | 'water' | 'electricity' | 'sanitation';

export type Permission =
  | 'dashboard:view'
  | 'complaints:view_all'
  | 'complaints:view_department'
  | 'complaints:update_status'
  | 'complaints:set_deadline'
  | 'complaints:verify_resolution'
  | 'complaints:assign_department'
  | 'complaints:escalate'
  | 'departments:view_all'
  | 'officers:manage'
  | 'system:overview'
  | 'city_updates:manage';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: RoleId;
  roleLabel: string;
  departmentId: DepartmentId | null;
  departmentName: string;
  badgeId: string;
  avatarInitials: string;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
  issuedAt: number;
  expiresAt: number;
  provider: 'demo' | 'firebase';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export type AuthResult =
  | { ok: true; session: AuthSession }
  | { ok: false; error: string; field?: 'email' | 'password' | 'general' };

export interface AuthAdapter {
  loginWithCredentials(credentials: LoginCredentials): Promise<AuthResult>;
  loginWithDemoAccount?(accountId: string): Promise<AuthResult>;
  logout(): Promise<void>;
  getSession(): Promise<AuthSession | null>;
}
