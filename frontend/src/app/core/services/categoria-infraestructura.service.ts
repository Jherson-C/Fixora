import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CategoriaInfraestructura } from '../models/categoria-infraestructura.model';

@Injectable({ providedIn: 'root' })
export class CategoriaInfraestructuraService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/categorias-infraestructura`;

  listar(): Observable<CategoriaInfraestructura[]> {
    return this.http.get<CategoriaInfraestructura[]>(this.base);
  }

  obtener(id: number): Observable<CategoriaInfraestructura> {
    return this.http.get<CategoriaInfraestructura>(`${this.base}/${id}`);
  }

  crear(categoria: CategoriaInfraestructura): Observable<CategoriaInfraestructura> {
    return this.http.post<CategoriaInfraestructura>(this.base, categoria);
  }

  actualizar(
    id: number,
    categoria: CategoriaInfraestructura,
  ): Observable<CategoriaInfraestructura> {
    return this.http.put<CategoriaInfraestructura>(`${this.base}/${id}`, categoria);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
