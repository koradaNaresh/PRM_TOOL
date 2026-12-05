export interface GenericResponse<T> {
  data: T;
  success: boolean;
  message: string;
  timestamp: string;
  correlationId: string;
}

export type UserRole = 'ROLE_ADMIN' | 'ROLE_SUPPLIER' | 'ROLE_BUYER' | 'ROLE_ENGINEER';

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organizationId: string;
  buyerSegment?: 'B2B' | 'B2C';
}
