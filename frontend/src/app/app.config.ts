import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { apiErrorInterceptor } from './core/interceptors/api-error.interceptor';
import { GlobalErrorHandler } from './core/error-boundary/global-error.handler';
import { AUTH_PROVIDER } from './core/auth/auth-provider';
import { ApiAuthProvider } from './core/auth/api-auth.provider';
import { MockAuthProvider } from './core/auth/mock-auth.provider';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([apiErrorInterceptor])),
    {
      provide: AUTH_PROVIDER,
      useClass: environment.useBackendApi ? ApiAuthProvider : MockAuthProvider,
    },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideClientHydration(withEventReplay())
  ]
};
