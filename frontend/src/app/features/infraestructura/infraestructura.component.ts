import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoriaInfraestructura } from '../../core/models/categoria-infraestructura.model';
import { Infraestructura } from '../../core/models/infraestructura.model';
import { AuthService } from '../../core/services/auth.service';
import { CategoriaInfraestructuraService } from '../../core/services/categoria-infraestructura.service';
import { InfraestructuraService } from '../../core/services/infraestructura.service';
import { ToastService } from '../../core/services/toast.service';
import { ESTADOS_INFRAESTRUCTURA } from '../../core/util/constantes';
import { extraerMensajeError } from '../../core/util/error.util';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { EstadoBadgeComponent } from '../../shared/components/estado-badge/estado-badge.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

@Component({
  selector: 'app-infraestructura',
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    ModalComponent,
    ConfirmDialogComponent,
    EstadoBadgeComponent,
    KpiCardComponent,
    SpinnerComponent,
  ],
  template: `
    <app-page-header
      titulo="Inventario de Activos Tecnológicos"
      subtitulo="Gestión del inventario de infraestructura, categorías y su estado operativo."
    >
      @if (auth.esAdmin()) {
        <button type="button" class="btn btn-primary fw-semibold" (click)="abrirCrear()">
          + Nuevo activo
        </button>
      }
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      <div class="row g-3 mb-4">
        <div class="col-6 col-xl-3">
          <app-kpi-card etiqueta="Total activos" [valor]="infraestructuras().length" icono="🗄️" />
        </div>
        <div class="col-6 col-xl-3">
          <app-kpi-card
            etiqueta="Operativos"
            [valor]="contarPorEstado('ACTIVO')"
            icono="✅"
            acento="verde"
          />
        </div>
        <div class="col-6 col-xl-3">
          <app-kpi-card
            etiqueta="En mantenimiento"
            [valor]="contarPorEstado('MANTENIMIENTO')"
            icono="🛠️"
            acento="ambar"
          />
        </div>
        <div class="col-6 col-xl-3">
          <app-kpi-card
            etiqueta="Críticos"
            [valor]="contarPorEstado('CRITICO')"
            icono="⚠️"
            acento="rojo"
          />
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div
          class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
        >
          <input
            type="search"
            class="form-control"
            style="max-width: 22rem"
            placeholder="Buscar por nombre, categoría o ubicación..."
            [value]="filtro()"
            (input)="filtro.set($any($event.target).value)"
          />
          <span class="badge text-bg-light border">{{ filtradas().length }} registros</span>
        </div>

        <div class="table-responsive">
          <table class="table align-middle mb-0 fixora-tabla">
            <thead>
              <tr>
                <th>ID</th>
                <th>Activo</th>
                <th>Categoría</th>
                <th>Ubicación</th>
                <th>Estado</th>
                <th class="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (infra of filtradas(); track infra.id) {
                <tr>
                  <td class="text-muted">ACT-{{ infra.id }}</td>
                  <td>
                    <div class="fw-medium">{{ infra.nombre }}</div>
                    <small class="text-muted d-inline-block text-truncate" style="max-width: 20rem">
                      {{ infra.descripcion || 'Sin descripción' }}
                    </small>
                  </td>
                  <td>{{ infra.categoria?.nombre || '—' }}</td>
                  <td>{{ infra.ubicacion }}</td>
                  <td><app-estado-badge [estado]="infra.estado" /></td>
                  <td class="text-end text-nowrap">
                    @if (auth.esAdmin()) {
                      <button class="btn btn-sm btn-outline-primary me-1" (click)="abrirEditar(infra)">
                        Editar
                      </button>
                      <button class="btn btn-sm btn-outline-danger" (click)="pedirEliminar(infra)">
                        Eliminar
                      </button>
                    } @else {
                      <span class="text-muted small">Solo lectura</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="text-center text-muted py-5">
                    No hay activos que coincidan con la búsqueda.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }

    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar activo' : 'Nuevo activo de infraestructura'"
      [grande]="true"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="mb-3">
          <label class="form-label fw-semibold" for="nombre">Nombre del activo *</label>
          <input
            id="nombre"
            type="text"
            class="form-control"
            formControlName="nombre"
            maxlength="150"
            placeholder="Ej. PostgreSQL Cluster Primario"
          />
          @if (invalido('nombre')) {
            <small class="text-danger">El nombre es obligatorio (máx. 150 caracteres).</small>
          }
        </div>

        <div class="row g-3 mb-3">
          <div class="col-md-6">
            <label class="form-label fw-semibold" for="categoria">Categoría *</label>
            <select id="categoria" class="form-select" formControlName="categoriaId">
              <option [ngValue]="null" disabled>Selecciona una categoría...</option>
              @for (categoria of categorias(); track categoria.id) {
                <option [ngValue]="categoria.id">{{ categoria.nombre }}</option>
              }
            </select>
            @if (invalido('categoriaId')) {
              <small class="text-danger">La categoría es obligatoria.</small>
            }
            @if (!categorias().length) {
              <small class="text-muted">
                No hay categorías. Crea una en el módulo "Categorías".
              </small>
            }
          </div>
          <div class="col-md-6">
            <label class="form-label fw-semibold" for="ubicacion">Ubicación *</label>
            <input
              id="ubicacion"
              type="text"
              class="form-control"
              formControlName="ubicacion"
              maxlength="150"
              placeholder="Ej. DC-01 · Sala Redes"
            />
            @if (invalido('ubicacion')) {
              <small class="text-danger">La ubicación es obligatoria.</small>
            }
          </div>
        </div>

        <div class="mb-3">
          <label class="form-label fw-semibold" for="estado">Estado *</label>
          <select id="estado" class="form-select" formControlName="estado">
            @for (estado of estados; track estado) {
              <option [value]="estado">{{ estado.replaceAll('_', ' ') }}</option>
            }
          </select>
        </div>

        <div class="mb-3">
          <label class="form-label fw-semibold" for="descripcion">Descripción</label>
          <textarea
            id="descripcion"
            class="form-control"
            rows="3"
            formControlName="descripcion"
            maxlength="500"
            placeholder="Detalles del activo, modelo, número de serie, etc."
          ></textarea>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-light" (click)="cerrarModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary fw-semibold" [disabled]="guardando()">
            @if (guardando()) {
              <span class="spinner-border spinner-border-sm me-2"></span>
            }
            {{ editando() ? 'Guardar cambios' : 'Registrar activo' }}
          </button>
        </div>
      </form>
    </app-modal>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      titulo="Eliminar activo"
      [mensaje]="'¿Eliminar el activo ' + (seleccionada()?.nombre || '') + '?'"
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class InfraestructuraComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly infraestructuraService = inject(InfraestructuraService);
  private readonly categoriaService = inject(CategoriaInfraestructuraService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly estados = ESTADOS_INFRAESTRUCTURA;

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly infraestructuras = signal<Infraestructura[]>([]);
  readonly categorias = signal<CategoriaInfraestructura[]>([]);
  readonly filtro = signal('');
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<Infraestructura | null>(null);
  readonly seleccionada = signal<Infraestructura | null>(null);

  readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    categoriaId: [null as number | null, [Validators.required]],
    ubicacion: ['', [Validators.required, Validators.maxLength(150)]],
    estado: ['ACTIVO', [Validators.required]],
    descripcion: ['', [Validators.maxLength(500)]],
  });

  readonly filtradas = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    if (!texto) {
      return this.infraestructuras();
    }
    return this.infraestructuras().filter((i) =>
      [i.nombre, i.categoria?.nombre ?? '', i.ubicacion, i.estado]
        .join(' ')
        .toLowerCase()
        .includes(texto),
    );
  });

  ngOnInit(): void {
    this.cargar();
  }

  contarPorEstado(estado: string): number {
    return this.infraestructuras().filter((i) => (i.estado || '').toUpperCase() === estado)
      .length;
  }

  invalido(campo: 'nombre' | 'categoriaId' | 'ubicacion'): boolean {
    const control = this.formulario.get(campo);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(): void {
    this.editando.set(null);
    this.formulario.reset({
      nombre: '',
      categoriaId: null,
      ubicacion: '',
      estado: 'ACTIVO',
      descripcion: '',
    });
    this.modalAbierto.set(true);
  }

  abrirEditar(infra: Infraestructura): void {
    this.editando.set(infra);
    this.formulario.reset({
      nombre: infra.nombre,
      categoriaId: infra.categoria?.id ?? null,
      ubicacion: infra.ubicacion,
      estado: (infra.estado || 'ACTIVO').toUpperCase(),
      descripcion: infra.descripcion ?? '',
    });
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

    const { nombre, categoriaId, ubicacion, estado, descripcion } = this.formulario.getRawValue();
    const payload: Infraestructura = {
      nombre,
      ubicacion,
      estado,
      descripcion,
      categoria: { id: categoriaId! } as CategoriaInfraestructura,
    };

    this.guardando.set(true);
    const enEdicion = this.editando();

    const peticion = enEdicion
      ? this.infraestructuraService.actualizar(enEdicion.id!, { ...payload, id: enEdicion.id })
      : this.infraestructuraService.crear(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success(enEdicion ? 'Activo actualizado' : 'Activo registrado');
        this.cerrarModal();
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        this.toast.error(extraerMensajeError(err));
      },
    });
  }

  pedirEliminar(infra: Infraestructura): void {
    this.seleccionada.set(infra);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const infra = this.seleccionada();
    if (!infra?.id) {
      return;
    }
    this.infraestructuraService.eliminar(infra.id).subscribe({
      next: () => {
        this.confirmarAbierto.set(false);
        this.seleccionada.set(null);
        this.toast.success('Activo eliminado');
        this.cargar();
      },
      error: () => this.confirmarAbierto.set(false),
    });
  }

  private cargar(): void {
    this.cargando.set(true);
    this.infraestructuraService.listar().subscribe({
      next: (datos) => {
        this.infraestructuras.set(datos);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });

    this.categoriaService.listar().subscribe({
      next: (datos) => this.categorias.set(datos),
      error: () => undefined,
    });
  }
}
