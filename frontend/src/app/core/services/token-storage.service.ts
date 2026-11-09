import { Injectable } from '@angular/core';

const TOKEN_KEY = 'fixora.token';
const USER_KEY = 'fixora.usuario';

/** Margen para considerar expirado un token que está a punto de vencer. */
const MARGEN_MS = 10_000;

export interface ClaimsJwt {
  exp?: number;
  email?: string;
  sub?: string;
}

/**
 * Almacenamiento del JWT.
 *
 * - Por defecto usa sessionStorage: el token desaparece al cerrar la pestaña.
 * - Solo con "Mantener sesión iniciada" se guarda en localStorage.
 * - Nunca se devuelve un token expirado: se valida el claim `exp`.
 * - Todos los accesos están protegidos con try/catch (modo privado, almacenamiento bloqueado).
 *
 * Nota: cualquier almacenamiento accesible desde JS es vulnerable a XSS; Angular
 * sanitiza las plantillas por defecto y el proyecto no usa innerHTML.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  /** true si al leer se descartó un token vencido (p. ej. al recargar la página). */
  private descartoVencido = false;

  /** Indica (una sola vez) si se descartó un token vencido. */
  consumirVencimiento(): boolean {
    const valor = this.descartoVencido;
    this.descartoVencido = false;
    return valor;
  }

  guardar(token: string, recordar: boolean): void {
    this.limpiar();
    this.escribir(recordar ? localStorage : sessionStorage, TOKEN_KEY, token);
  }

  /** Devuelve el token solo si existe y no ha expirado. */
  obtener(): string | null {
    const token = this.leer(sessionStorage, TOKEN_KEY) ?? this.leer(localStorage, TOKEN_KEY);
    if (!token) {
      return null;
    }
    if (this.expirado(token)) {
      this.descartoVencido = true;
      this.limpiar();
      return null;
    }
    return token;
  }

  guardarUsuario(json: string): void {
    // El perfil se guarda junto al token, en el mismo almacenamiento.
    const almacen = this.leer(localStorage, TOKEN_KEY) ? localStorage : sessionStorage;
    this.escribir(almacen, USER_KEY, json);
  }

  obtenerUsuario(): string | null {
    return this.leer(sessionStorage, USER_KEY) ?? this.leer(localStorage, USER_KEY);
  }

  limpiar(): void {
    for (const almacen of [sessionStorage, localStorage]) {
      try {
        almacen.removeItem(TOKEN_KEY);
        almacen.removeItem(USER_KEY);
      } catch {
        // Almacenamiento no disponible: nada que limpiar.
      }
    }
  }

  /** Milisegundos que le quedan al token (0 si no tiene exp o ya venció). */
  msRestantes(token: string): number {
    const exp = this.claims(token)?.exp;
    return exp ? Math.max(0, exp * 1000 - Date.now() - MARGEN_MS) : 0;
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
