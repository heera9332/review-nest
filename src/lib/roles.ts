export type AppUserRole = 'admin' | 'employee' | 'subscriber' | 'vendor'

export interface RoleCheckUser {
  role?: string | null
}

/**
 * Returns true if the role string is `admin`.
 */
export function isAdminRole(role?: string | null): boolean {
  return role === 'admin'
}

/**
 * Returns true if the role string is `employee`.
 */
export function isEmployeeRole(role?: string | null): boolean {
  return role === 'employee'
}

/**
 * Returns true if the role string grants staff/admin permissions (`admin` or `employee`).
 */
export function isStaffRole(role?: string | null): boolean {
  return role === 'admin' || role === 'employee'
}

/**
 * Returns true if the user is an `admin`.
 */
export function isAdminUser(user?: RoleCheckUser | null): boolean {
  return isAdminRole(user?.role)
}

/**
 * Returns true if the user is an `admin` or `employee`.
 */
export function isStaffUser(user?: RoleCheckUser | null): boolean {
  return isStaffRole(user?.role)
}

/**
 * Returns true if the user is allowed to verify or revoke verification of a business.
 * Strictly restricted to `admin` only.
 */
export function canVerifyBusiness(user?: RoleCheckUser | null): boolean {
  return isAdminRole(user?.role)
}
