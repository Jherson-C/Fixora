import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, RegisterRequest } from '../models/auth.model';
import { Usuario } from '../models/usuario.model';
import { normalizarCorreo } from '../util/correo.util';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/usuarios`;
  private readonly authBase = `${environment.apiBaseUrl}/auth`;

  listar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.base);
  }

  obtener(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.base}/${id}`);
  }

  crear(usuario: Usuario): Observable<Usuario> {
    return this.http.post<Usuario>(this.base, this.conCorreoNormalizado(usuario));
  }

  /**
   * Crea la cuenta en el servicio de autenticación (Supabase) y su registro
   * local. El backend asigna el rol USER; el rol definitivo se aplica con
   * `actualizar()`.
   */
  registrar(datos: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.authBase}/register`, {
      ...datos,
      email: normalizarCorreo(datos.email),
    });
  }

  actualizar(id: number, usuario: Usuario): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.base}/${id}`, this.conCorreoNormalizado(usuario));
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  private conCorreoNormalizado(usuario: Usuario): Usuario {
    return { ...usuario, correo: normalizarCorreo(usuario.correo) };
  }
}
