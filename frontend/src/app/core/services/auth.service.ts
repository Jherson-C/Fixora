import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, of, shareReplay, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  LoginRequest,
  RecoverPasswordRequest,
  RegisterRequest,
  ResetPasswordRequest,
} from '../models/auth.model';
import { Usuario } from '../models/usuario.model';
import { CacheHttpService } from '../interceptors/cache.interceptor';
import { normalizarCorreo } from '../util/correo.util';
import { TokenStorageService } from './token-storage.service';

export type MotivoSalida = 'manual' | 'expirada' | 'invalida';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly almacen = inject(TokenStorageService);
  private readonly cache = inject(CacheHttpService);
  private readonly base = `${environment.apiBaseUrl}/auth`;

  private readonly _token = signal<string | null>(this.almacen.obtener());
  private readonly _refreshToken = signal<string | null>(this.almacen.obtenerRefresh());
  private readonly _usuario = signal<Usuario | null>(
    this._token() || this._refreshToken() ? this.leerUsuarioGuardado() : null,
  );
  private temporizador: ReturnType<typeof setTimeout> | null = null;

  /** Evita lanzar varias renovaciones simultáneas cuando varias peticiones reciben 401. */
  private refreshEnCurso$: Observable<AuthResponse> | null = null;

  readonly usuario = this._usuario.asReadonly();
  readonly token = this._token.asReadonly();
  readonly refreshToken = this._refreshToken.asReadonly();
  readonly autenticado = computed(() => !!this._token());
  readonly rol = computed(() => this._usuario()?.rol ?? null);
  readonly esAdmin = computed(() => this.rol() === 'ADMIN');
  readonly esGestor = computed(() => this.rol() === 'ADMIN' || this.rol() === 'TECNICO');

  constructor() {
    const token = this._token();
    if (token) {
      this.programarExpiracion(token);
    }
  }

  login(credenciales: LoginRequest, recordar = false): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.base}/login`, {
        ...credenciales,
        email: normalizarCorreo(credenciales.email),
      })
      .pipe(tap((respuesta) => this.guardarSesion(respuesta, recordar)));
  }

  register(datos: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/register`, {
      ...datos,
      email: normalizarCorreo(datos.email),
    });
  }

  /**
   * Pide al backend que envíe el correo de recuperación (POST /auth/recover).
   * La respuesta es siempre la misma exista o no la cuenta.
   */
  recuperarPassword(email: string): Observable<void> {
    const datos: RecoverPasswordRequest = { email: normalizarCorreo(email) };
    return this.http.post<void>(`${this.base}/recover`, datos);
  }

  /**
   * Cambia la contraseña con el access token del enlace de recuperación
   * (POST /auth/reset-password). El token viaja en el fragmento de la URL.
   */
  restablecerPassword(accessToken: string, password: string): Observable<void> {
    const datos: ResetPasswordRequest = { accessToken, password };
    return this.http.post<void>(`${this.base}/reset-password`, datos);
  }

  /**
   * Renueva el access token con el refresh token guardado (POST /auth/refresh).
   * Si varias peticiones fallan con 401 a la vez, comparten la misma renovación.
   */
  refrescarToken(): Observable<AuthResponse> {
    const refreshToken = this._refreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('No hay refresh token disponible'));
    }

    if (!this.refreshEnCurso$) {
      this.refreshEnCurso$ = this.http
        .post<AuthResponse>(`${this.base}/refresh`, { refresh_token: refreshToken })
        .pipe(
          tap((respuesta) => this.guardarRenovacion(respuesta)),
          finalize(() => (this.refreshEnCurso$ = null)),
          shareReplay(1),
        );
    }
    return this.refreshEnCurso$;
  }

  /** true si la sesión se puede renovar sin volver a pedir credenciales. */
  puedeRenovar(): boolean {
    return !!this._refreshToken();
  }

  /** Obtiene el usuario local (rol incluido) asociado al token actual. */
  cargarPerfil(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.base}/me`).pipe(tap((usuario) => this.guardarUsuario(usuario)));
  }

  /** El usuario autenticado cambia su nombre (PUT /api/auth/me). */
  actualizarPerfil(nombre: string): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.base}/me`, { nombre }).pipe(tap((usuario) => this.guardarUsuario(usuario)));
  }

  /**
   * Devuelve el usuario actual, cargándolo si aún no está en memoria.
   * Varias entidades (incidencia, comentario) exigen una referencia al usuario.
   */
  asegurarPerfil(): Observable<Usuario> {
    const actual = this._usuario();
    return actual?.id != null ? of(actual) : this.cargarPerfil();
  }

  /** true si la sesión guardada ya había vencido al cargar la página. */
  sesionVencioAlCargar(): boolean {
    return this.almacen.consumirVencimiento();
  }

  /**
   * ¿Hay un access token vigente? Si venció y no hay forma de renovarlo, limpia
   * la sesión. Con refresh token la conserva para que el guard la renueve.
   */
  sesionVigente(): boolean {
    const token = this._token();
    if (token && !this.almacen.expirado(token)) {
      return true;
    }
    if (token && !this.puedeRenovar()) {
      this.limpiarSesion();
    }
    return false;
  }

  /**
   * Cierra la sesión. Si el motivo no es manual, vuelve al login indicando por qué
   * y a dónde regresar después de autenticarse.
   */
  logout(motivo: MotivoSalida = 'manual'): void {
    const destino = this.router.url;

    // Avisa al servidor antes de limpiar la sesión local. El backend no revoca
    // el JWT (Supabase es stateless); solo confirma el cierre.
    this.http.post(`${this.base}/logout`, {}).subscribe({ error: () => undefined });

    this.limpiarSesion();
    const queryParams =
      motivo === 'manual' || destino.startsWith('/login') ? {} : { motivo, returnUrl: destino };
    this.router.navigate(['/login'], { queryParams });
  }

  private limpiarSesion(): void {
    if (this.temporizador) {
      clearTimeout(this.temporizador);
      this.temporizador = null;
    }
    this.almacen.limpiar();
    this.cache.limpiar();
    this._token.set(null);
    this._refreshToken.set(null);
    this._usuario.set(null);
  }

  private guardarSesion(respuesta: AuthResponse, recordar: boolean): void {
    const token = respuesta?.access_token ?? null;
    if (token) {
      const refresh = respuesta?.refresh_token ?? null;
      this.almacen.guardar(token, refresh, recordar);
      this._token.set(token);
      this._refreshToken.set(refresh);
      this.programarExpiracion(token);
    }
  }

  /** Supabase rota el refresh token en cada renovación: se guardan ambos de nuevo. */
  private guardarRenovacion(respuesta: AuthResponse): void {
    const token = respuesta?.access_token ?? null;
    if (token) {
      const refresh = respuesta?.refresh_token ?? null;
      this.almacen.renovar(token, refresh);
      this._token.set(token);
      if (refresh) {
        this._refreshToken.set(refresh);
      }
      this.programarExpiracion(token);
    }
  }

  /**
   * Al vencer el JWT: si hay refresh token se renueva en segundo plano;
   * si no (o la renovación falla) se cierra la sesión.
   */
  private programarExpiracion(token: string): void {
    if (this.temporizador) {
      clearTimeout(this.temporizador);
      this.temporizador = null;
    }
    const restante = this.almacen.msRestantes(token);
    if (restante === null) {
      return;
    }
    // setTimeout no admite más de ~24,8 días; los JWT de Supabase duran 1 h.
    this.temporizador = setTimeout(() => {
      if (this.puedeRenovar()) {
        this.refrescarToken().subscribe({ error: () => this.logout('expirada') });
      } else {
        this.logout('expirada');
      }
    }, Math.min(restante, 2_147_000_000));
  }

  private guardarUsuario(usuario: Usuario): void {
    this.almacen.guardarUsuario(JSON.stringify(usuario));
    this._usuario.set(usuario);
  }

  private leerUsuarioGuardado(): Usuario | null {
    const crudo = this.almacen.obtenerUsuario();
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
