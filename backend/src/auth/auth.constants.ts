export const APPLICATION_ROLES = [
  'ROLE_ADMIN',
  'ROLE_SUPPLIER',
  'ROLE_BUYER',
  'ROLE_ENGINEER',
] as const;

export type ApplicationRole = (typeof APPLICATION_ROLES)[number];

export function isApplicationRole(value: string): value is ApplicationRole {
  return APPLICATION_ROLES.some((role) => role === value);
}

export const ROLES_METADATA_KEY = 'prm:roles';
export const PERMISSIONS_METADATA_KEY = 'prm:permissions';
export const REFRESH_COOKIE_NAME = 'prm_refresh';
export const JWT_ISSUER = 'prm-api';
export const JWT_AUDIENCE = 'prm-application';
