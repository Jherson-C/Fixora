import { Injectable, inject, signal } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { incidenciaActiva, mantenimientoActivo } from '../util/constantes';
import { IncidenciaService } from './incidencia.service';
import { InfraestructuraService } from './infraestructura.service';
import { MantenimientoService } from './mantenimiento.service';

/**
 * Contadores globales que muestra el menú lateral. Las vistas llaman a
 * `refrescar()` después de crear/editar/eliminar para mantenerlos al día.
 */
@Injectable({ providedIn: 'root' })
export class ContadoresService {
  private readonly incidencias = inject(IncidenciaService);
  private readonly infraestructuras = inject(InfraestructuraService);
  private readonly mantenimientos = inject(MantenimientoService);

  readonly incidenciasActivas = signal<number | null>(null);
  readonly mantenimientosActivos = signal<number | null>(null);
  readonly activos = signal<number | null>(null);

  refrescar(): void {
    forkJoin({
      inc: this.incidencias.listar().pipe(catchError(() => of(null))),
      infra: this.infraestructuras.listar().pipe(catchError(() => of(null))),
      mant: this.mantenimientos.listar().pipe(catchError(() => of(null))),
    }).subscribe(({ inc, infra, mant }) => {
      if (inc) {
        this.incidenciasActivas.set(inc.filter((i) => incidenciaActiva(i.estado)).length);
      }
      if (infra) {
        this.activos.set(infra.length);
      }
      if (mant) {
        this.mantenimientosActivos.set(mant.filter((m) => mantenimientoActivo(m.estado)).length);
      }
    });
  }
}
