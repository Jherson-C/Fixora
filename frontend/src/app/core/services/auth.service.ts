import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, RegisterRequest } from '../models/auth.model';
import { Usuario } from '../models/usuario.model';
import { CacheHttpService } from '../interceptors/cache.interceptor';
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
  private readonly _usuario = signal<Usuario | null>(this._token() ? this.leerUsuarioGuardado() : null);
  private temporizador: ReturnType<typeof setTimeout> | null = null;

  readonly usuario = this._usuario.asReadonly();
  readonly token = this._token.asReadonly();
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
      .post<AuthResponse>(`${this.base}/login`, credenciales)
      .pipe(tap((respuesta) => this.guardarToken(respuesta, recordar)));
  }

  register(datos: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/register`, datos);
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

  /** Comprueba (y limpia) un token vencido. Lo usan los guards antes de cada navegación. */
  sesionVigente(): boolean {
    const token = this._token();
    if (token && this.almacen.expirado(token)) {
      this.limpiarSesion();
      return false;
    }
    return !!token;
  }

  /**
   * Cierra la sesión. Si el motivo no es manual, vuelve al login indicando por qué
   * y a dónde regresar después de autenticarse.
   */
  logout(motivo: MotivoSalida = 'manual'): void {
    const destino = this.router.url;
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
    this._usuario.set(null);
  }

  private guardarToken(respuesta: AuthResponse, recordar: boolean): void {
    const token = respuesta?.access_token ?? null;
    if (token) {
      this.almacen.guardar(token, recordar);
      this._token.set(token);
      this.programarExpiracion(token);
    }
  }

  /** Cierra la sesión automáticamente cuando el JWT vence. */
  private programarExpiracion(token: string): void {
    if (this.temporizador) {
      clearTimeout(this.temporizador);
    }
    const restante = this.almacen.msRestantes(token);
    // setTimeout no admite más de ~24,8 días; los JWT de Supabase duran 1 h.
    this.temporizador = setTimeout(() => this.logout('expirada'), Math.min(restante, 2_147_000_000));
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
