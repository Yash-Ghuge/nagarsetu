import { ALL_DEPARTMENT_IDS } from './departments';
import type { AuthUser, DepartmentId, Permission, RoleId } from './types';

export const ROLE_PERMISSIONS: Record<RoleId, readonly Permission[]> = {
  super_admin: [
    'dashboard:view',
    'complaints:view_all',
    'complaints:view_department',
    'complaints:update_status',
    'complaints:set_deadline',
    'complaints:verify_resolution',
    'complaints:assign_department',
    'complaints:escalate',
    'departments:view_all',
    'officers:manage',
    'system:overview',
    'city_updates:manage',
  ],
  department_officer: [
    'dashboard:view',
    'complaints:view_department',
    'complaints:update_status',
    'complaints:set_deadline',
    'complaints:verify_resolution',
    'city_updates:manage',
  ],
};

export function getUserPermissions(user: AuthUser | null): Set<Permission> {
  if (!user) return new Set();
  return new Set(ROLE_PERMISSIONS[user.role] ?? []);
}

export function hasPermission(user: AuthUser | null, permission: Permission): boolean {
  if (!user) return false;
  return ROLE_PERMISSIONS[user.role]?.includes(permission) ?? false;
}

export function hasAnyPermission(user: AuthUser | null, permissions: Permission[]): boolean {
  return permissions.some((permission) => hasPermission(user, permission));
}

export function getAccessibleDepartmentIds(user: AuthUser | null): DepartmentId[] {
  if (!user) return [];
  if (hasPermission(user, 'complaints:view_all')) {
    return ALL_DEPARTMENT_IDS;
  }
  return user.departmentId ? [user.departmentId] : [];
}

export function canAccessComplaint(
  user: AuthUser | null,
  complaintDepartmentId: DepartmentId
): boolean {
  if (!user) return false;
  if (hasPermission(user, 'complaints:view_all')) {
    return true;
  }
  if (hasPermission(user, 'complaints:view_department')) {
    return user.departmentId === complaintDepartmentId;
  }
  return false;
}

export function filterComplaintsForUser<T extends { departmentId: DepartmentId }>(
  user: AuthUser | null,
  items: T[]
): T[] {
  if (!user) return [];
  if (hasPermission(user, 'complaints:view_all')) {
    return items;
  }
  if (hasPermission(user, 'complaints:view_department') && user.departmentId) {
    return items.filter((item) => item.departmentId === user.departmentId);
  }
  return [];
}
