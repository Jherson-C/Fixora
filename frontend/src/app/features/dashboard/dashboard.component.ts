import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Incidencia } from '../../core/models/incidencia.model';
import { Infraestructura } from '../../core/models/infraestructura.model';
import { Mantenimiento } from '../../core/models/mantenimiento.model';
import { HistorialEstado } from '../../core/models/historial-estado.model';
import { HistorialEstadoService } from '../../core/services/historial-estado.service';
import { IncidenciaService } from '../../core/services/incidencia.service';
import { InfraestructuraService } from '../../core/services/infraestructura.service';
import { MantenimientoService } from '../../core/services/mantenimiento.service';
import { EstadoBadgeComponent } from '../../shared/components/estado-badge/estado-badge.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

@Component({
  selector: 'app-dashboard',
  imports: [PageHeaderComponent, KpiCardComponent, EstadoBadgeComponent, SpinnerComponent, RouterLink],
  template: `
    <app-page-header
      titulo="Centro de Mando Operativo"
      subtitulo="Supervisión de infraestructura, incidencias y mantenimiento."
    >
      <button
        type="button"
        class="btn btn-sm btn-outline-secondary align-self-center"
        (click)="cargar()"
      >
        Actualizar
      </button>
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (error()) {
      <div class="alert alert-warning d-flex flex-wrap align-items-center gap-2" role="alert">
        <span class="flex-grow-1">
          No se pudieron cargar todos los datos. Verifica la conexión con el backend.
        </span>
        <button type="button" class="btn btn-sm btn-outline-dark" (click)="cargar()">
          Reintentar
        </button>
      </div>
    }

    @if (!cargando()) {
      <div class="row g-3 mb-4">
        <div class="col-6 col-xl-3">
          <app-kpi-card
            etiqueta="Activos de infraestructura"
            [valor]="totalActivos()"
            detalle="nodos registrados"
          />
        </div>
        <div class="col-6 col-xl-3">
          <app-kpi-card
            etiqueta="Incidencias activas"
            [valor]="incidenciasActivas().length"
            [detalle]="criticas() + ' en riesgo'"
            acento="rojo"
          />
        </div>
        <div class="col-6 col-xl-3">
          <app-kpi-card
            etiqueta="Mantenimientos programados"
            [valor]="mantenimientosProgramados().length"
            [detalle]="mantenimientos().length + ' en total'"
            acento="ambar"
          />
        </div>
        <div class="col-6 col-xl-3">
          <app-kpi-card
            etiqueta="Activos operativos"
            [valor]="activosOperativos()"
            [detalle]="disponibilidad() + '% disponibilidad'"
            acento="verde"
          />
        </div>
      </div>

      <div class="row g-3">
        <!-- Incidencias prioritarias -->
        <div class="col-12 col-xl-8">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white d-flex justify-content-between align-items-center">
              <span class="fw-semibold">Incidencias en curso</span>
              <span class="badge text-bg-light border">{{ incidenciasActivas().length }} activas</span>
            </div>
            <div class="table-responsive">
              <table class="table align-middle mb-0 fixora-tabla">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Incidencia</th>
                    <th>Infraestructura</th>
                    <th>Reportado por</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  @for (incidencia of prioritarias(); track incidencia.id) {
                    <tr>
                      <td class="text-muted">INC-{{ incidencia.id }}</td>
                      <td class="fw-medium">{{ incidencia.titulo }}</td>
                      <td>{{ incidencia.infraestructura.nombre || '—' }}</td>
                      <td>{{ incidencia.usuario?.nombre || '—' }}</td>
                      <td><app-estado-badge [estado]="incidencia.estado" /></td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="5" class="text-center text-muted py-4">
                        No hay incidencias activas.
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Estado de servicios -->
        <div class="col-12 col-xl-4">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white fw-semibold">Estado de servicios críticos</div>
            <ul class="list-group list-group-flush">
              @for (infra of serviciosDestacados(); track infra.id) {
                <li class="list-group-item d-flex justify-content-between align-items-center">
                  <div>
                    <div class="fw-medium">{{ infra.nombre }}</div>
                    <small class="text-muted">{{ infra.ubicacion }}</small>
                  </div>
                  <app-estado-badge [estado]="infra.estado" />
                </li>
              } @empty {
                <li class="list-group-item text-center text-muted py-4">
                  Sin infraestructura registrada.
                </li>
              }
            </ul>
          </div>
        </div>

        <!-- Telemetría / distribución -->
        <div class="col-12 col-xl-8">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white fw-semibold">
              Distribución de incidencias por estado
            </div>
            <div class="card-body">
              @if (barras().length) {
                <div class="fixora-barras">
                  @for (barra of barras(); track barra.estado) {
                    <a
                      class="fixora-barra-col text-decoration-none"
                      [routerLink]="['/incidencias']"
                      [queryParams]="{ estado: barra.estado }"
                      [attr.title]="'Ver incidencias en estado ' + barra.estado"
                    >
                      <div class="fixora-barra" [style.height.%]="barra.alto">
                        <span>{{ barra.valor }}</span>
                      </div>
                      <small class="text-muted text-truncate d-block mt-2" style="max-width: 6rem">
                        {{ barra.estado.replaceAll('_', ' ') }}
                      </small>
                    </a>
                  }
                </div>
              } @else {
                <p class="text-muted text-center py-5 mb-0">Sin datos de telemetría.</p>
              }
            </div>
          </div>
        </div>

        <!-- Bitácora -->
        <div class="col-12 col-xl-4">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white fw-semibold">Bitácora de eventos recientes</div>
            <ul class="list-group list-group-flush">
              @for (evento of bitacora(); track evento.id) {
                <li class="list-group-item">
                  <div class="small">
                    Cambio de estado <strong>{{ evento.estadoAnterior }}</strong> →
                    <strong>{{ evento.estadoNuevo }}</strong>
                  </div>
                  <small class="text-muted">
                    Incidencia #{{ evento.incidencia.id }} ·
                    {{ evento.usuarioQueCambio?.nombre || 'sistema' }}
                  </small>
                </li>
              } @empty {
                <li class="list-group-item text-center text-muted py-4">
                  Sin eventos registrados.
                </li>
              }
            </ul>
          </div>
        </div>
      </div>
    }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly incidenciaService = inject(IncidenciaService);
  private readonly infraestructuraService = inject(InfraestructuraService);
  private readonly mantenimientoService = inject(MantenimientoService);
  private readonly historialService = inject(HistorialEstadoService);

  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly incidencias = signal<Incidencia[]>([]);
  readonly infraestructuras = signal<Infraestructura[]>([]);
  readonly mantenimientos = signal<Mantenimiento[]>([]);
  readonly historial = signal<HistorialEstado[]>([]);

  readonly totalActivos = computed(() => this.infraestructuras().length);

  readonly incidenciasActivas = computed(() =>
    this.incidencias().filter(
      (i) => !['RESUELTA', 'RESUELTO', 'CERRADA', 'CERRADO'].includes((i.estado || '').toUpperCase()),
    ),
  );

  readonly criticas = computed(
    () =>
      this.incidenciasActivas().filter((i) => (i.estado || '').toUpperCase() === 'ABIERTA').length +
      this.infraestructuras().filter((i) => (i.estado || '').toUpperCase() === 'CRITICO').length,
  );

  readonly mantenimientosProgramados = computed(() =>
    this.mantenimientos().filter((m) =>
      ['PROGRAMADO', 'EN_EJECUCION', 'EN_PROGRESO'].includes((m.estado || '').toUpperCase()),
    ),
  );

  readonly activosOperativos = computed(
    () =>
      this.infraestructuras().filter((i) => (i.estado || '').toUpperCase() === 'ACTIVO').length,
  );

  readonly disponibilidad = computed(() => {
    const total = this.infraestructuras().length;
    if (!total) {
      return '0.0';
    }
    return ((this.activosOperativos() / total) * 100).toFixed(1);
  });

  readonly prioritarias = computed(() => this.incidenciasActivas().slice(0, 6));

  readonly serviciosDestacados = computed(() => this.infraestructuras().slice(0, 6));

  readonly bitacora = computed(() => this.historial().slice(0, 6));

  readonly barras = computed(() => {
    const conteo = new Map<string, number>();
    for (const incidencia of this.incidencias()) {
      const estado = (incidencia.estado || 'SIN ESTADO').toUpperCase();
      conteo.set(estado, (conteo.get(estado) ?? 0) + 1);
    }
    const entradas = [...conteo.entries()];
    const maximo = Math.max(1, ...entradas.map(([, valor]) => valor));
    return entradas.map(([estado, valor]) => ({
      estado,
      valor,
      alto: Math.max(12, Math.round((valor / maximo) * 100)),
    }));
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);

    forkJoin({
      incidencias: this.incidenciaService.listar().pipe(catchError(() => of(null))),
      infraestructuras: this.infraestructuraService.listar().pipe(catchError(() => of(null))),
      mantenimientos: this.mantenimientoService.listar().pipe(catchError(() => of(null))),
      historial: this.historialService.listar().pipe(catchError(() => of(null))),
    }).subscribe(({ incidencias, infraestructuras, mantenimientos, historial }) => {
      // Si alguna petición falló conservamos las demás y avisamos al usuario
      // en lugar de mostrar ceros como si la carga hubiera sido correcta.
      this.error.set(!incidencias || !infraestructuras || !mantenimientos || !historial);
      this.incidencias.set(incidencias ?? []);
      this.infraestructuras.set(infraestructuras ?? []);
      this.mantenimientos.set(mantenimientos ?? []);
      this.historial.set(historial ?? []);
      this.cargando.set(false);
    });
  }
}
