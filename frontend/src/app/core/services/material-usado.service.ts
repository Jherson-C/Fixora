import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MaterialUsado } from '../models/material-usado.model';

@Injectable({ providedIn: 'root' })
export class MaterialUsadoService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/materiales-usados`;

  listar(): Observable<MaterialUsado[]> {
    return this.http.get<MaterialUsado[]>(this.base);
  }

  crear(material: MaterialUsado): Observable<MaterialUsado> {
    return this.http.post<MaterialUsado>(this.base, material);
  }

  actualizar(id: number, material: MaterialUsado): Observable<MaterialUsado> {
    return this.http.put<MaterialUsado>(`${this.base}/${id}`, material);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
