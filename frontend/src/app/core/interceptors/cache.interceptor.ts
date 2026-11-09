import { HttpContextToken, HttpEvent, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, shareReplay, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

/** Marca una petición GET para que ignore la caché (p. ej. botón "Actualizar"). */
export const SIN_CACHE = new HttpContextToken<boolean>(() => false);

/** Vida de una respuesta en caché. */
const TTL_MS = 30_000;

/**
 * Caché en memoria de las lecturas a la API.
 * Varias vistas piden los mismos catálogos (incidencias, activos, técnicos…):
 * con la caché, navegar entre secciones no repite viajes al servidor y las
 * peticiones idénticas simultáneas se comparten (una sola llamada).
 * Cualquier escritura (POST/PUT/DELETE) vacía la caché para no mostrar datos viejos.
 */
@Injectable({ providedIn: 'root' })
export class CacheHttpService {
  private readonly entradas = new Map<string, { vence: number; respuesta: Observable<HttpEvent<unknown>> }>();

  obtener(clave: string): Observable<HttpEvent<unknown>> | null {
    const entrada = this.entradas.get(clave);
    if (!entrada) {
      return null;
    }
    if (entrada.vence < Date.now()) {
      this.entradas.delete(clave);
      return null;
    }
    return entrada.respuesta;
  }

  guardar(clave: string, respuesta: Observable<HttpEvent<unknown>>): void {
    this.entradas.set(clave, { vence: Date.now() + TTL_MS, respuesta });
  }

  quitar(clave: string): void {
    this.entradas.delete(clave);
  }

  limpiar(): void {
    this.entradas.clear();
  }
}

export const cacheInterceptor: HttpInterceptorFn = (req, next) => {
  const cache = inject(CacheHttpService);

  if (!req.url.startsWith(environment.apiBaseUrl) || req.url.includes('/auth/')) {
    return next(req);
  }

  if (req.method !== 'GET') {
    cache.limpiar();
    return next(req).pipe(tap((evento) => evento instanceof HttpResponse && cache.limpiar()));
  }

  if (req.context.get(SIN_CACHE)) {
    return next(req);
  }

  const clave = req.urlWithParams;
  const enCache = cache.obtener(clave);
  if (enCache) {
    return enCache;
  }

  const respuesta = next(req).pipe(
    // Los errores no se guardan: el siguiente intento vuelve al servidor.
    catchError((error) => {
      cache.quitar(clave);
      return throwError(() => error);
    }),
    shareReplay({ bufferSize: 1, refCount: false }),
  );
  cache.guardar(clave, respuesta);
  return respuesta;
};
