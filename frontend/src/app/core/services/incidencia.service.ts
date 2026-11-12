import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Incidencia } from '../models/incidencia.model';
import { FiltrosIncidencia, Pagina } from '../models/pagina.model';

@Injectable({ providedIn: 'root' })
export class IncidenciaService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/incidencias`;

  /** Lista completa optimizada (para métricas del Dashboard y selectores). */
  listar(): Observable<Incidencia[]> {
    return this.http.get<Incidencia[]>(this.base);
  }

  /** Página de incidencias filtrada y ordenada en el servidor. */
  listarPaginado(f: FiltrosIncidencia): Observable<Pagina<Incidencia>> {
    let params = new HttpParams().set('page', f.page).set('size', f.size).set('sort', f.sort ?? 'id,desc');
    const opcionales: Record<string, string | number | boolean | null | undefined> = {
      q: f.q?.trim(),
      estado: f.estado,
      activas: f.activas || undefined,
      categoriaId: f.categoriaId,
      infraestructuraId: f.infraestructuraId,
      asignacion: f.asignacion,
      usuarioId: f.usuarioId,
    };
    for (const [clave, valor] of Object.entries(opcionales)) {
      if (valor !== undefined && valor !== null && valor !== '') {
        params = params.set(clave, valor);
      }
    }
    return this.http.get<Pagina<Incidencia>>(`${this.base}/paginado`, { params });
  }

  /** Obtiene una incidencia específica por ID para la vista de Detalle, evitando descargar toda la lista. */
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
