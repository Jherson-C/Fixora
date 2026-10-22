import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { extraerMensajeError } from '../util/error.util';

/**
 * Centraliza el manejo de errores HTTP y muestra retroalimentación al usuario.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const esAuthPublica =
        req.url.includes('/auth/login') ||
        req.url.includes('/auth/register') ||
        req.url.includes('/auth/refresh');

      if (!esAuthPublica) {
        if (error.status === 401) {
          auth.logout();
          toast.error('Tu sesión expiró. Inicia sesión nuevamente.');
          router.navigate(['/login']);
        } else {
          toast.error(extraerMensajeError(error));
        }
      }

      return throwError(() => error);
    }),
  );
};
