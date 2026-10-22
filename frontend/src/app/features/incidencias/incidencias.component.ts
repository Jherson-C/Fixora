import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Incidencia } from '../../core/models/incidencia.model';
import { Infraestructura } from '../../core/models/infraestructura.model';
import { AuthService } from '../../core/services/auth.service';
import { IncidenciaService } from '../../core/services/incidencia.service';
import { InfraestructuraService } from '../../core/services/infraestructura.service';
import { ToastService } from '../../core/services/toast.service';
import { ESTADOS_INCIDENCIA } from '../../core/util/constantes';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { EstadoBadgeComponent } from '../../shared/components/estado-badge/estado-badge.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { TablaComponent } from '../../shared/components/tabla/tabla.component';

@Component({
  selector: 'app-incidencias',
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    ModalComponent,
    ConfirmDialogComponent,
    EstadoBadgeComponent,
    SpinnerComponent,
    TablaComponent,
  ],
  template: `
    <app-page-header
      titulo="Gestión de Incidencias"
      subtitulo="Registra, prioriza y da seguimiento a los incidentes que afectan la infraestructura."
    >
      <button type="button" class="btn btn-primary fw-semibold" (click)="abrirCrear()">
        + Reportar nueva incidencia
      </button>
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <label class="form-label small fw-semibold mb-1" for="filtroEstado">Filtrar por estado</label>
          <select
            id="filtroEstado"
            class="form-select"
            style="max-width: 14rem"
            [value]="estadoFiltro()"
            (change)="alCambiarEstado($any($event.target).value)"
          >
            <option value="">Todos los estados</option>
            @for (estado of estados; track estado) {
              <option [value]="estado">{{ estado.replaceAll('_', ' ') }}</option>
            }
          </select>
        </div>
        @if (filtro() || estadoFiltro()) {
          <button type="button" class="btn btn-outline-secondary" (click)="limpiarFiltros()">
            Limpiar filtros
          </button>
        }
      </div>

      <app-tabla
        [filtro]="filtro()"
        (filtroChange)="alFiltrar($event)"
        [total]="filtradas().length"
        placeholder="Buscar por título, estado o infraestructura..."
      >
        <thead>
          <tr>
            <th>ID</th>
            <th>Título</th>
            <th>Infraestructura</th>
            <th>Reportado por</th>
            <th>Estado</th>
            <th class="text-end">Acciones</th>
          </tr>
        </thead>
        <tbody>
          @for (incidencia of filtradas(); track incidencia.id) {
            <tr>
              <td class="text-muted">INC-{{ incidencia.id }}</td>
              <td>
                <div class="fw-medium">{{ incidencia.titulo }}</div>
                <small class="text-muted d-inline-block text-truncate" style="max-width: 24rem">
                  {{ incidencia.descripcion }}
                </small>
              </td>
              <td>{{ incidencia.infraestructura.nombre || '—' }}</td>
              <td>{{ incidencia.usuario?.nombre || '—' }}</td>
              <td><app-estado-badge [estado]="incidencia.estado" /></td>
              <td class="text-end text-nowrap">
                @if (puedeEditar(incidencia)) {
                  <button
                    class="btn btn-sm btn-outline-primary me-1"
                    (click)="abrirEditar(incidencia)"
                  >
                    Editar
                  </button>
                }
                @if (auth.esAdmin()) {
                  <button class="btn btn-sm btn-outline-danger" (click)="pedirEliminar(incidencia)">
                    Eliminar
                  </button>
                }
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="6" class="text-center text-muted py-5">
                No hay incidencias que coincidan con la búsqueda.
              </td>
            </tr>
          }
        </tbody>
      </app-tabla>
    }

    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar incidencia' : 'Reportar nueva incidencia'"
      [subtitulo]="editando() ? 'Edita los datos del incidente seleccionado' : 'Completa los datos del incidente'"
      [grande]="true"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="mb-3">
          <label class="form-label fw-semibold" for="titulo">Título de la incidencia *</label>
          <input
            id="titulo"
            type="text"
            class="form-control"
            formControlName="titulo"
            placeholder="Ej. Caída de réplica primaria del clúster de base de datos"
            maxlength="150"
          />
          @if (invalido('titulo')) {
            <small class="text-danger">El título es obligatorio (máx. 150 caracteres).</small>
          }
        </div>

        <div class="row g-3 mb-3">
          <div class="col-md-7">
            <label class="form-label fw-semibold" for="infraestructura">Infraestructura afectada *</label>
            <select id="infraestructura" class="form-select" formControlName="infraestructuraId">
              <option [ngValue]="null" disabled>Selecciona un activo...</option>
              @for (infra of infraestructuras(); track infra.id) {
                <option [ngValue]="infra.id">{{ infra.nombre }} — {{ infra.ubicacion }}</option>
              }
            </select>
            @if (invalido('infraestructuraId')) {
              <small class="text-danger">Selecciona la infraestructura afectada.</small>
            }
            @if (!infraestructuras().length) {
              <small class="text-muted">
                No hay infraestructura registrada. Crea una antes de reportar incidencias.
              </small>
            }
          </div>
          <div class="col-md-5">
            <label class="form-label fw-semibold" for="estado">Estado *</label>
            <select id="estado" class="form-select" formControlName="estado">
              @for (estado of estados; track estado) {
                <option [value]="estado">{{ estado.replaceAll('_', ' ') }}</option>
              }
            </select>
            @if (!auth.esGestor()) {
              <small class="text-muted">Solo técnicos o administradores cambian el estado.</small>
            }
          </div>
        </div>

        <div class="mb-3">
          <label class="form-label fw-semibold" for="descripcion">Descripción detallada del fallo *</label>
          <textarea
            id="descripcion"
            class="form-control"
            rows="4"
            formControlName="descripcion"
            maxlength="1000"
            placeholder="Describe los síntomas observados, mensajes de error o el código de diagnóstico..."
          ></textarea>
          <div class="d-flex justify-content-between">
            @if (invalido('descripcion')) {
              <small class="text-danger">La descripción es obligatoria (máx. 1000 caracteres).</small>
            }
            <small class="text-muted ms-auto">
              {{ formulario.value.descripcion?.length || 0 }}/1000
            </small>
          </div>
        </div>

        <div class="alert alert-light border small mb-0">
          <strong>Trazabilidad certificada:</strong> el reporte quedará firmado con tu usuario
          ({{ auth.usuario()?.nombre || 'usuario actual' }}) como usuario reportante.
        </div>

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-light" (click)="cerrarModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary fw-semibold" [disabled]="guardando()">
            @if (guardando()) {
              <span class="spinner-border spinner-border-sm me-2"></span>
            }
            {{ editando() ? 'Guardar cambios' : 'Registrar incidencia' }}
          </button>
        </div>
      </form>
    </app-modal>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      titulo="Eliminar incidencia"
      [mensaje]="'¿Eliminar la incidencia ' + (seleccionada()?.titulo || '') + '?'"
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class IncidenciasComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly incidenciaService = inject(IncidenciaService);
  private readonly infraestructuraService = inject(InfraestructuraService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly estados = ESTADOS_INCIDENCIA;

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly incidencias = signal<Incidencia[]>([]);
  readonly infraestructuras = signal<Infraestructura[]>([]);
  readonly filtro = signal('');
  /** Estado seleccionado para filtrar; se refleja en la URL (`?estado=`). */
  readonly estadoFiltro = signal('');
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<Incidencia | null>(null);
  readonly seleccionada = signal<Incidencia | null>(null);

  readonly formulario = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.maxLength(150)]],
    infraestructuraId: [null as number | null, [Validators.required]],
    estado: ['ABIERTA', [Validators.required]],
    descripcion: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  readonly filtradas = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    const estado = this.estadoFiltro();

    let datos = this.incidencias();

    if (texto) {
      datos = datos.filter((i) =>
        [i.titulo, i.estado, i.infraestructura?.nombre ?? '', i.usuario?.nombre ?? '']
          .join(' ')
          .toLowerCase()
          .includes(texto),
      );
    }

    if (estado) {
      datos = datos.filter((i) => (i.estado || '').toUpperCase() === estado);
    }

    return datos;
  });

  ngOnInit(): void {
    // Los filtros viven en la URL (?q=texto&estado=ABIERTA), así la vista
    // filtrada se puede compartir con un enlace directo y el historial es
    // navegable. La URL es la fuente de verdad; los cambios del usuario
    // se escriben de vuelta con `Router.navigate`.
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.filtro.set(params.get('q') ?? '');

        const estado = (params.get('estado') ?? '').toUpperCase();
        const esValido = (ESTADOS_INCIDENCIA as readonly string[]).includes(estado);
        this.estadoFiltro.set(esValido ? estado : '');
      });

    this.cargar();
  }

  /** Sincroniza los filtros actuales con los query params de la URL. */
  private sincronizarQueryParams(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: this.filtro().trim() || null,
        estado: this.estadoFiltro() || null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  alFiltrar(texto: string): void {
    this.filtro.set(texto);
    this.sincronizarQueryParams();
  }

  alCambiarEstado(estado: string): void {
    this.estadoFiltro.set(estado);
    this.sincronizarQueryParams();
  }

  /** Quita ?q y ?estado de la URL; el `queryParamMap` restaura los signals. */
  limpiarFiltros(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: null, estado: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  invalido(campo: 'titulo' | 'infraestructuraId' | 'descripcion'): boolean {
    const control = this.formulario.get(campo);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(): void {
    this.editando.set(null);
    this.formulario.reset({
      titulo: '',
      infraestructuraId: null,
      estado: 'ABIERTA',
      descripcion: '',
    });
    this.formulario.get('estado')?.enable();
    this.modalAbierto.set(true);
  }

  /** Un USER solo puede editar sus propias incidencias; TECNICO/ADMIN, todas. */
  puedeEditar(incidencia: Incidencia): boolean {
    if (this.auth.esGestor()) {
      return true;
    }
    const actual = this.auth.usuario();
    return actual?.id != null && incidencia.usuario?.id === actual.id;
  }

  abrirEditar(incidencia: Incidencia): void {
    if (!this.puedeEditar(incidencia)) {
      return;
    }
    this.editando.set(incidencia);
    this.formulario.reset({
      titulo: incidencia.titulo,
      infraestructuraId: incidencia.infraestructura?.id ?? null,
      estado: (incidencia.estado || 'ABIERTA').toUpperCase(),
      descripcion: incidencia.descripcion,
    });
    if (this.auth.esGestor()) {
      this.formulario.get('estado')?.enable();
    } else {
      this.formulario.get('estado')?.disable();
    }
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.editando.set(null);
  }

  guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { titulo, descripcion, estado, infraestructuraId } = this.formulario.getRawValue();
    const payload: Incidencia = {
      titulo,
      descripcion,
      estado,
      infraestructura: { id: infraestructuraId! } as Infraestructura,
    };

    this.guardando.set(true);
    const enEdicion = this.editando();

    const peticion = enEdicion
      ? this.incidenciaService.actualizar(enEdicion.id!, { ...payload, id: enEdicion.id })
      : this.incidenciaService.crear(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success(enEdicion ? 'Incidencia actualizada' : 'Incidencia registrada');
        this.cerrarModal();
        this.cargar();
      },
      error: () => {
        // El errorInterceptor ya muestra el mensaje; aquí solo restauramos el estado.
        this.guardando.set(false);
      },
    });
  }

  pedirEliminar(incidencia: Incidencia): void {
    this.seleccionada.set(incidencia);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const incidencia = this.seleccionada();
    if (!incidencia?.id) {
      return;
    }
    this.incidenciaService.eliminar(incidencia.id).subscribe({
      next: () => {
        this.confirmarAbierto.set(false);
        this.seleccionada.set(null);
        this.toast.success('Incidencia eliminada');
        this.cargar();
      },
      error: () => this.confirmarAbierto.set(false),
    });
  }

  private cargar(): void {
    this.cargando.set(true);
    this.incidenciaService.listar().subscribe({
      next: (datos) => {
        this.incidencias.set(datos);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });

    this.infraestructuraService.listar().subscribe({
      next: (datos) => this.infraestructuras.set(datos),
      error: () => undefined,
    });
  }
}
