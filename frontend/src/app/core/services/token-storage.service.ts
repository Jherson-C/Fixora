import { Injectable } from '@angular/core';

const TOKEN_KEY = 'fixora.token';
const REFRESH_KEY = 'fixora.refresh';
const USER_KEY = 'fixora.usuario';

/** Margen para considerar expirado un token que está a punto de vencer. */
const MARGEN_MS = 10_000;

export interface ClaimsJwt {
  exp?: number;
  email?: string;
  sub?: string;
}

/**
 * Almacenamiento de la sesión (access token, refresh token y perfil).
 *
 * - Por defecto usa sessionStorage: la sesión desaparece al cerrar la pestaña.
 * - Solo con "Mantener sesión iniciada" se guarda en localStorage.
 * - Nunca se devuelve un access token expirado: se valida el claim `exp`.
 *   Si hay refresh token, la sesión se puede renovar en lugar de cerrarse.
 * - Todos los accesos están protegidos con try/catch (modo privado, almacenamiento bloqueado).
 *
 * Nota: cualquier almacenamiento accesible desde JS es vulnerable a XSS; Angular
 * sanitiza las plantillas por defecto y el proyecto no usa innerHTML.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  /** true si al leer se descartó una sesión vencida (p. ej. al recargar la página). */
  private descartoVencido = false;

  /** Indica (una sola vez) si se descartó una sesión vencida. */
  consumirVencimiento(): boolean {
    const valor = this.descartoVencido;
    this.descartoVencido = false;
    return valor;
  }

  /** Guarda una sesión nueva (login) en el almacenamiento elegido. */
  guardar(token: string, refresh: string | null, recordar: boolean): void {
    this.limpiar();
    const almacen = recordar ? localStorage : sessionStorage;
    this.escribir(almacen, TOKEN_KEY, token);
    if (refresh) {
      this.escribir(almacen, REFRESH_KEY, refresh);
    }
  }

  /** Actualiza los tokens tras una renovación, en el mismo almacenamiento de la sesión. */
  renovar(token: string, refresh: string | null): void {
    const almacen = this.almacenActual();
    this.escribir(almacen, TOKEN_KEY, token);
    if (refresh) {
      this.escribir(almacen, REFRESH_KEY, refresh);
    }
  }

  /**
   * Devuelve el access token solo si existe y no ha expirado.
   * Un token vencido sin refresh token cierra la sesión guardada.
   */
  obtener(): string | null {
    const token = this.leer(sessionStorage, TOKEN_KEY) ?? this.leer(localStorage, TOKEN_KEY);
    if (!token) {
      return null;
    }
    if (this.expirado(token)) {
      if (!this.obtenerRefresh()) {
        this.descartoVencido = true;
        this.limpiar();
      }
      return null;
    }
    return token;
  }

  obtenerRefresh(): string | null {
    return this.leer(sessionStorage, REFRESH_KEY) ?? this.leer(localStorage, REFRESH_KEY);
  }

  guardarUsuario(json: string): void {
    this.escribir(this.almacenActual(), USER_KEY, json);
  }

  obtenerUsuario(): string | null {
    return this.leer(sessionStorage, USER_KEY) ?? this.leer(localStorage, USER_KEY);
  }

  limpiar(): void {
    for (const almacen of [sessionStorage, localStorage]) {
      try {
        almacen.removeItem(TOKEN_KEY);
        almacen.removeItem(REFRESH_KEY);
        almacen.removeItem(USER_KEY);
      } catch {
        // Almacenamiento no disponible: nada que limpiar.
      }
    }
  }

  /** Milisegundos que le quedan al token (null si no trae `exp`). */
  msRestantes(token: string): number | null {
    const exp = this.claims(token)?.exp;
    return exp ? Math.max(0, exp * 1000 - Date.now() - MARGEN_MS) : null;
  }

  expirado(token: string): boolean {
    const exp = this.claims(token)?.exp;
    // Sin exp legible el token no es confiable.
    return !exp || exp * 1000 - MARGEN_MS <= Date.now();
  }

  claims(token: string): ClaimsJwt | null {
    try {
      const payload = token.split('.')[1];
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join(''),
      );
      return JSON.parse(json) as ClaimsJwt;
    } catch {
      return null;
    }
  }

  /** La sesión vive donde esté guardado el token (localStorage solo si se pidió recordarla). */
  private almacenActual(): Storage {
    return this.leer(localStorage, TOKEN_KEY) || this.leer(localStorage, REFRESH_KEY) ? localStorage : sessionStorage;
  }

  private leer(almacen: Storage, clave: string): string | null {
    try {
      return almacen.getItem(clave);
    } catch {
      return null;
    }
  }

  private escribir(almacen: Storage, clave: string, valor: string): void {
    try {
      almacen.setItem(clave, valor);
    } catch {
      // Sin almacenamiento la sesión dura solo mientras la página esté abierta.
    }
  }
}
