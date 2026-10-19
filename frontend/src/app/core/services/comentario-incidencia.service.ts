import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ComentarioIncidencia } from '../models/comentario-incidencia.model';

@Injectable({ providedIn: 'root' })
export class ComentarioIncidenciaService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/comentarios-incidencia`;

  listar(): Observable<ComentarioIncidencia[]> {
    return this.http.get<ComentarioIncidencia[]>(this.base);
  }

  crear(comentario: ComentarioIncidencia): Observable<ComentarioIncidencia> {
    return this.http.post<ComentarioIncidencia>(this.base, comentario);
  }

  actualizar(
    id: number,
    comentario: ComentarioIncidencia,
  ): Observable<ComentarioIncidencia> {
    return this.http.put<ComentarioIncidencia>(`${this.base}/${id}`, comentario);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
