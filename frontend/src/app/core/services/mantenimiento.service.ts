import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Mantenimiento } from '../models/mantenimiento.model';

@Injectable({ providedIn: 'root' })
export class MantenimientoService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/mantenimientos`;

  listar(): Observable<Mantenimiento[]> {
    return this.http.get<Mantenimiento[]>(this.base);
  }


  listarPaginado(page: number = 0, size: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    
    return this.http.get<any>(this.base, { params });
  }

  obtener(id: number): Observable<Mantenimiento> {
    return this.http.get<Mantenimiento>(`${this.base}/${id}`);
  }

  crear(mantenimiento: Mantenimiento): Observable<Mantenimiento> {
    return this.http.post<Mantenimiento>(this.base, mantenimiento);
  }

  actualizar(id: number, mantenimiento: Mantenimiento): Observable<Mantenimiento> {
    return this.http.put<Mantenimiento>(`${this.base}/${id}`, mantenimiento);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}