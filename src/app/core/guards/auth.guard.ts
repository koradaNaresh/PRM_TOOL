import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';

export const authGuard: CanActivateFn = (_route, state) => {
  const platformId = inject(PLATFORM_ID);
  if (!isPlatformBrowser(platformId)) return true;
  const router = inject(Router);
  return localStorage.getItem('prm-access-token') ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
