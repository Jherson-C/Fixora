import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

export const esRutaAuthPublica = (url: string): boolean =>
  url.includes('/auth/login') ||
  url.includes('/auth/register') ||
  url.includes('/auth/refresh') ||
  url.includes('/auth/recover') ||
  url.includes('/auth/reset-password');

/**
 * Adjunta el JWT (Supabase) a las peticiones hacia nuestra API; nunca se envía
 * a otros dominios ni a los endpoints públicos de autenticación.
 *
 * Si el backend responde 401, intenta renovar el access token con el refresh
 * token y repite la petición original una sola vez. Si la renovación falla,
 * devuelve el 401 original y el errorInterceptor cierra la sesión.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const aplica = req.url.startsWith(environment.apiBaseUrl) && !esRutaAuthPublica(req.url);

  if (token && aplica) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || !aplica || !auth.puedeRenovar()) {
        return throwError(() => error);
      }

      return auth.refrescarToken().pipe(
        catchError(() => throwError(() => error)),
        switchMap((respuesta) => {
          const nuevoToken = respuesta.access_token;
          if (!nuevoToken) {
            return throwError(() => error);
          }
          return next(req.clone({ setHeaders: { Authorization: `Bearer ${nuevoToken}` } }));
        }),
      );
    }),
  );
};
