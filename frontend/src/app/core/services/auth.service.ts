import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Observable,
  finalize,
  shareReplay,
  tap,
  throwError,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
} from '../models/auth.model';
import { Usuario } from '../models/usuario.model';
import { normalizarCorreo } from '../util/correo.util';

const TOKEN_KEY = 'fixora.token';
const REFRESH_KEY = 'fixora.refresh';
const USER_KEY = 'fixora.usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/auth`;

  private readonly _usuario = signal<Usuario | null>(this.leerUsuarioGuardado());
  private readonly _token = signal<string | null>(this.leerTokenGuardado());
  private readonly _refreshToken = signal<string | null>(
    this.leerRefreshTokenGuardado(),
  );

  /** Evita lanzar varias renovaciones simultáneas cuando varias peticiones reciben 401. */
  private refreshEnCurso$: Observable<AuthResponse> | null = null;

  readonly usuario = this._usuario.asReadonly();
  readonly token = this._token.asReadonly();
  readonly refreshToken = this._refreshToken.asReadonly();
  readonly autenticado = computed(() => !!this._token());
  readonly rol = computed(() => this._usuario()?.rol ?? null);
  readonly esAdmin = computed(() => this.rol() === 'ADMIN');
  readonly esGestor = computed(
    () => this.rol() === 'ADMIN' || this.rol() === 'TECNICO',
  );

  login(credenciales: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.base}/login`, {
        ...credenciales,
        email: normalizarCorreo(credenciales.email),
      })
      .pipe(tap((respuesta) => this.guardarTokens(respuesta)));
  }

  register(datos: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/register`, {
      ...datos,
      email: normalizarCorreo(datos.email),
    });
  }

  /**
   * Renueva el access token con el refresh token guardado.
   * Si varias peticiones fallan con 401 a la vez, comparten la misma petición
   * de renovación para no saturar el backend.
   */
  refrescarToken(): Observable<AuthResponse> {
    const refreshToken = this._refreshToken();

    if (!refreshToken) {
      return throwError(() => new Error('No hay refresh token disponible'));
    }

    let peticion = this.refreshEnCurso$;

    if (!peticion) {
      peticion = this.http
        .post<AuthResponse>(`${this.base}/refresh`, {
          refresh_token: refreshToken,
        })
        .pipe(
          tap((respuesta) => this.guardarTokens(respuesta)),
          finalize(() => {
            this.refreshEnCurso$ = null;
          }),
          shareReplay(1),
        );
      this.refreshEnCurso$ = peticion;
    }

    return peticion;
  }

  /** Obtiene el usuario local (rol incluido) asociado al token actual. */
  cargarPerfil(): Observable<Usuario> {
    return this.http
      .get<Usuario>(`${this.base}/me`)
      .pipe(tap((usuario) => this.guardarUsuario(usuario)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    this._token.set(null);
    this._refreshToken.set(null);
    this._usuario.set(null);
  }

  private guardarTokens(respuesta: AuthResponse): void {
    const token = respuesta?.access_token ?? null;
    const refreshToken = respuesta?.refresh_token ?? null;

    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      this._token.set(token);
    }

    if (refreshToken) {
      localStorage.setItem(REFRESH_KEY, refreshToken);
      this._refreshToken.set(refreshToken);
    }
  }

  private guardarUsuario(usuario: Usuario): void {
    localStorage.setItem(USER_KEY, JSON.stringify(usuario));
    this._usuario.set(usuario);
  }

  private leerTokenGuardado(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  private leerRefreshTokenGuardado(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  }

  private leerUsuarioGuardado(): Usuario | null {
    const crudo = localStorage.getItem(USER_KEY);
    if (!crudo) {
      return null;
    }
    try {
      return JSON.parse(crudo) as Usuario;
    } catch {
      return null;
    }
  }
}
