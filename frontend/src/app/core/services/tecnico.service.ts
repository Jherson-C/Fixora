import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Tecnico } from '../models/tecnico.model';

@Injectable({ providedIn: 'root' })
export class TecnicoService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/tecnicos`;

  listar(): Observable<Tecnico[]> {
    return this.http.get<Tecnico[]>(this.base);
  }

  listarPaginado(page: number = 0, size: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    
    return this.http.get<any>(this.base, { params });
  }

  obtener(id: number): Observable<Tecnico> {
    return this.http.get<Tecnico>(`${this.base}/${id}`);
  }

  crear(tecnico: Tecnico): Observable<Tecnico> {
    return this.http.post<Tecnico>(this.base, tecnico);
  }

  actualizar(id: number, tecnico: Tecnico): Observable<Tecnico> {
    return this.http.put<Tecnico>(`${this.base}/${id}`, tecnico);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}