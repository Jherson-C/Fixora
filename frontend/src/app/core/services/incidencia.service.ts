import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Incidencia } from '../models/incidencia.model';

@Injectable({ providedIn: 'root' })
export class IncidenciaService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/incidencias`;

  listar(): Observable<Incidencia[]> {
    return this.http.get<Incidencia[]>(this.base);
  }

  obtener(id: number): Observable<Incidencia> {
    return this.http.get<Incidencia>(`${this.base}/${id}`);
  }

  crear(incidencia: Incidencia): Observable<Incidencia> {
    return this.http.post<Incidencia>(this.base, incidencia);
  }

  actualizar(id: number, incidencia: Incidencia): Observable<Incidencia> {
    return this.http.put<Incidencia>(`${this.base}/${id}`, incidencia);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
