import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Infraestructura } from '../models/infraestructura.model';

@Injectable({ providedIn: 'root' })
export class InfraestructuraService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/infraestructuras`;

  listar(): Observable<Infraestructura[]> {
    return this.http.get<Infraestructura[]>(this.base);
  }

  obtener(id: number): Observable<Infraestructura> {
    return this.http.get<Infraestructura>(`${this.base}/${id}`);
  }

  crear(infraestructura: Infraestructura): Observable<Infraestructura> {
    return this.http.post<Infraestructura>(this.base, infraestructura);
  }

  actualizar(id: number, infraestructura: Infraestructura): Observable<Infraestructura> {
    return this.http.put<Infraestructura>(`${this.base}/${id}`, infraestructura);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
