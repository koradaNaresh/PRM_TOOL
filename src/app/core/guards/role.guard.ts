import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models/generic-response';
import { AuthSessionService } from '../auth/auth-session.service';

export const roleGuard: CanActivateFn = route => {
  const router = inject(Router);
  const allowed = route.data['roles'] as UserRole[] | undefined;
  const session = inject(AuthSessionService);
  if (!session.isAuthenticated()) return router.createUrlTree(['/login']);
  return !allowed?.length || session.hasRole(allowed as readonly UserRole[]) ? true : router.createUrlTree(['/not-found'], { queryParams: { access: 'denied' } });
};
