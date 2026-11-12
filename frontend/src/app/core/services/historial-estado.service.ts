import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HistorialEstado } from '../models/historial-estado.model';

@Injectable({ providedIn: 'root' })
export class HistorialEstadoService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/historial-estados`;

  listar(): Observable<HistorialEstado[]> {
    return this.http.get<HistorialEstado[]>(this.base);
  }

  crear(historial: HistorialEstado): Observable<HistorialEstado> {
    return this.http.post<HistorialEstado>(this.base, historial);
  }

  actualizar(id: number, historial: HistorialEstado): Observable<HistorialEstado> {
    return this.http.put<HistorialEstado>(`${this.base}/${id}`, historial);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
