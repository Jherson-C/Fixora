import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

const esRutaAuthPublica = (url: string): boolean =>
  url.includes('/auth/login') ||
  url.includes('/auth/register') ||
  url.includes('/auth/refresh');

/**
 * Adjunta el token JWT (Supabase) a cada petición saliente.
 *
 * Si el backend responde 401, intenta renovar el access token con el refresh
 * token y repite la petición original una sola vez. Si la renovación falla,
 * cierra la sesión para que el usuario vuelva a iniciar sesión.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();

  if (token && !esRutaAuthPublica(req.url)) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const puedeRefrescar =
        error.status === 401 &&
        !esRutaAuthPublica(req.url) &&
        !!auth.refreshToken();

      if (!puedeRefrescar) {
        return throwError(() => error);
      }

      return auth.refrescarToken().pipe(
        catchError((errorRefresh) => {
          auth.logout();
          return throwError(() => errorRefresh);
        }),
        switchMap((respuesta) => {
          const nuevoToken = respuesta.access_token;

          if (!nuevoToken) {
            auth.logout();
            return throwError(() => error);
          }

          return next(
            req.clone({
              setHeaders: { Authorization: `Bearer ${nuevoToken}` },
            }),
          );
        }),
      );
    }),
  );
};
