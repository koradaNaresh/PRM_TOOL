import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models/generic-response';

export const roleGuard: CanActivateFn = route => {
  const router = inject(Router);
  const allowed = route.data['roles'] as UserRole[] | undefined;
  try {
    const user = JSON.parse(localStorage.getItem('prm-user') ?? 'null') as { role?: UserRole } | null;
    return !allowed?.length || (!!user && allowed.includes(user.role as UserRole)) ? true : router.createUrlTree(['/dashboard'], { queryParams: { access: 'denied' } });
  } catch {
    return router.createUrlTree(['/login']);
  }
};
