export interface GenericResponse<T> {
  data: T;
  success: boolean;
  message: string;
  timestamp: string;
  correlationId: string;
}

export type UserRole = 'ROLE_ADMIN' | 'ROLE_SUPPLIER' | 'ROLE_B2B_BUYER' | 'ROLE_B2C_BUYER' | 'ROLE_ENGINEER';

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organizationId: string;
}
