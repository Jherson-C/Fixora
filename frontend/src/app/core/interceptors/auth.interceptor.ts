import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/**
 * Adjunta el JWT (Supabase) a las peticiones hacia nuestra API.
 * Nunca se envía a otros dominios ni a los endpoints públicos de autenticación.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();

  const esApiPropia = req.url.startsWith(environment.apiBaseUrl);
  const esAuthPublica = req.url.includes('/auth/login') || req.url.includes('/auth/register');

  if (token && esApiPropia && !esAuthPublica) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(req);
};
