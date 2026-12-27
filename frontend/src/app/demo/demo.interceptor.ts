import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { defer, delay, of, throwError, timer, switchMap } from 'rxjs';
import { TokenStorageService } from '../core/services/token-storage.service';
import { ErrorDemo, atender } from './demo-api';
import { cargarBase, guardarBase } from './demo-bd';

const PREFIJO = '/api/';
/** Pequeña espera para que se vean los estados de carga. */
const LATENCIA_MS = 150;

/** Responde a la API desde el navegador. Va al final de la cadena: nada sale a la red. */
export const demoInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(PREFIJO)) {
    return next(req);
  }
  const almacen = inject(TokenStorageService);

  return defer(() => {
    const token = req.headers.get('Authorization')?.replace('Bearer ', '');
    const correo = token && !almacen.expirado(token) ? (almacen.claims(token)?.email ?? null) : null;
    try {
      const bd = cargarBase();
      const respuesta = atender(bd, {
        metodo: req.method,
        ruta: req.url.slice(PREFIJO.length),
        params: req.params,
        cuerpo: req.body,
        correo,
      });
      if (req.method !== 'GET') {
        guardarBase(bd);
      }
      // Copia: la vista no debe compartir referencias con la base guardada en memoria.
      return of(new HttpResponse({ status: 200, url: req.url, body: structuredClone(respuesta) })).pipe(delay(LATENCIA_MS));
    } catch (error) {
      if (!(error instanceof ErrorDemo)) {
        throw error;
      }
      const fallo = new HttpErrorResponse({ status: error.status, url: req.url, error: { message: error.message } });
      return timer(LATENCIA_MS).pipe(switchMap(() => throwError(() => fallo)));
    }
  });
};
