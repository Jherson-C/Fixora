import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { extraerMensajeError } from '../util/error.util';
import { esRutaAuthPublica } from './auth.interceptor';

/** Evita varios avisos cuando fallan a la vez muchas peticiones con 401. */
let cerrandoSesion = false;

/**
 * Punto único de manejo de errores HTTP (los componentes no repiten el aviso):
 * - 401: el authInterceptor ya intentó renovar el token; si llega aquí la sesión
 *   no se pudo recuperar → cierra sesión y vuelve al login con returnUrl.
 * - 403: rol insuficiente → aviso, sin cerrar la sesión.
 * - Resto (0, 400, 404, 409, 422, 5xx): aviso con el mensaje del backend.
 * Las rutas públicas de login/registro muestran su error dentro del formulario.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // El logout ya limpió la sesión local: si el aviso al servidor falla, no importa.
      if (esRutaAuthPublica(req.url) || req.url.includes('/auth/logout')) {
        return throwError(() => error);
      }

      if (error.status === 401) {
        if (!cerrandoSesion && auth.token()) {
          cerrandoSesion = true;
          toast.warning(extraerMensajeError(error));
          auth.logout('expirada');
          setTimeout(() => (cerrandoSesion = false), 1500);
        }
      } else {
        // 403 incluido: el usuario sigue autenticado, solo se le informa.
        toast.error(extraerMensajeError(error));
      }

      return throwError(() => error);
    }),
  );
};
