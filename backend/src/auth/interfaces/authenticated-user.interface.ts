import { ApplicationRole } from '../auth.constants';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  organization: string;
  role: ApplicationRole;
  roles: ApplicationRole[];
  permissions: string[];
  partnerId: string | null;
  buyerSegment: 'B2B' | 'B2C' | null;
}
