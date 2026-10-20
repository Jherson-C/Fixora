import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Incidencia } from '../../core/models/incidencia.model';
import { Mantenimiento } from '../../core/models/mantenimiento.model';
import { Tecnico } from '../../core/models/tecnico.model';
import { AuthService } from '../../core/services/auth.service';
import { IncidenciaService } from '../../core/services/incidencia.service';
import { MantenimientoService } from '../../core/services/mantenimiento.service';
import { TecnicoService } from '../../core/services/tecnico.service';
import { ToastService } from '../../core/services/toast.service';
import { ESTADOS_MANTENIMIENTO } from '../../core/util/constantes';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { EstadoBadgeComponent } from '../../shared/components/estado-badge/estado-badge.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { TablaComponent } from '../../shared/components/tabla/tabla.component';

/** La fecha de fin no puede ser anterior a la de inicio. */
const rangoFechasValidator: ValidatorFn = (
  grupo: AbstractControl,
): ValidationErrors | null => {
  const inicio = grupo.get('fechaInicio')?.value;
  const fin = grupo.get('fechaFin')?.value;
  if (!inicio || !fin) {
    return null;
  }
  return new Date(fin) < new Date(inicio) ? { rangoFechas: true } : null;
};

@Component({
  selector: 'app-mantenimientos',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    PageHeaderComponent,
    ModalComponent,
    ConfirmDialogComponent,
    EstadoBadgeComponent,
    KpiCardComponent,
    SpinnerComponent,
    TablaComponent,
  ],
  template: `
    <app-page-header
      titulo="Gestión de Mantenimientos"
      subtitulo="Supervisión, programación y trazabilidad de las intervenciones técnicas."
    >
      @if (auth.esAdmin()) {
        <button type="button" class="btn btn-primary fw-semibold" (click)="abrirCrear()">
          + Nuevo mantenimiento
        </button>
      }
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      <div class="row g-3 mb-4">
        <div class="col-6 col-xl-3">
          <app-kpi-card etiqueta="Total órdenes" [valor]="mantenimientos().length" icono="📋" />
        </div>
        <div class="col-6 col-xl-3">
          <app-kpi-card
            etiqueta="Programados"
            [valor]="contarPorEstado('PROGRAMADO')"
            icono="📅"
            acento="ambar"
          />
        </div>
        <div class="col-6 col-xl-3">
          <app-kpi-card
            etiqueta="En ejecución"
            [valor]="enEjecucion()"
            icono="⚙️"
            acento="azul"
          />
        </div>
        <div class="col-6 col-xl-3">
          <app-kpi-card
            etiqueta="Completados"
            [valor]="contarPorEstado('COMPLETADO')"
            icono="✅"
            acento="verde"
          />
        </div>
      </div>

      <app-tabla
        [filtro]="filtro()"
        (filtroChange)="filtro.set($event)"
        [total]="filtrados().length"
        placeholder="Buscar por descripción, técnico o estado..."
      >
        <thead>
          <tr>
            <th>ID</th>
            <th>Descripción</th>
            <th>Incidencia</th>
            <th>Técnico</th>
            <th>Inicio</th>
            <th>Estado</th>
            <th class="text-end">Acciones</th>
          </tr>
        </thead>
        <tbody>
          @for (mant of filtrados(); track mant.id) {
            <tr>
              <td class="text-muted">MNT-{{ mant.id }}</td>
              <td class="fw-medium">{{ mant.descripcion }}</td>
              <td>INC-{{ mant.incidencia.id ?? '—' }}</td>
              <td>{{ mant.tecnico.nombre }} {{ mant.tecnico.apellido }}</td>
              <td>{{ mant.fechaInicio | date: 'dd/MM/yy HH:mm' }}</td>
              <td><app-estado-badge [estado]="mant.estado" /></td>
              <td class="text-end text-nowrap">
                @if (auth.esGestor()) {
                  <button class="btn btn-sm btn-outline-primary me-1" (click)="abrirEditar(mant)">
                    Editar
                  </button>
                }
                @if (auth.esAdmin()) {
                  <button class="btn btn-sm btn-outline-danger" (click)="pedirEliminar(mant)">
                    Eliminar
                  </button>
                }
                @if (!auth.esGestor()) {
                  <span class="text-muted small">Solo lectura</span>
                }
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="7" class="text-center text-muted py-5">
                No hay mantenimientos que coincidan con la búsqueda.
              </td>
            </tr>
          }
        </tbody>
      </app-tabla>
    }

    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar mantenimiento' : 'Nuevo mantenimiento'"
      [grande]="true"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="mb-3">
          <label class="form-label fw-semibold" for="descripcion">Descripción *</label>
          <textarea
            id="descripcion"
            class="form-control"
            rows="2"
            formControlName="descripcion"
            maxlength="1000"
            placeholder="Describe la intervención a realizar..."
          ></textarea>
          @if (invalido('descripcion')) {
            <small class="text-danger">La descripción es obligatoria.</small>
          }
        </div>

        <div class="row g-3 mb-3">
          <div class="col-md-6">
            <label class="form-label fw-semibold" for="incidencia">Incidencia asociada *</label>
            <select id="incidencia" class="form-select" formControlName="incidenciaId">
              <option [ngValue]="null" disabled>Selecciona una incidencia...</option>
              @for (incidencia of incidencias(); track incidencia.id) {
                <option [ngValue]="incidencia.id">INC-{{ incidencia.id }} · {{ incidencia.titulo }}</option>
              }
            </select>
            @if (invalido('incidenciaId')) {
              <small class="text-danger">La incidencia es obligatoria.</small>
            }
          </div>
          <div class="col-md-6">
            <label class="form-label fw-semibold" for="tecnico">Técnico asignado *</label>
            <select id="tecnico" class="form-select" formControlName="tecnicoId">
              <option [ngValue]="null" disabled>Selecciona un técnico...</option>
              @for (tecnico of tecnicos(); track tecnico.id) {
                <option [ngValue]="tecnico.id">
                  {{ tecnico.nombre }} {{ tecnico.apellido }} — {{ tecnico.especialidad }}
                </option>
              }
            </select>
            @if (invalido('tecnicoId')) {
              <small class="text-danger">El técnico es obligatorio.</small>
            }
          </div>
        </div>

        <div class="row g-3 mb-3">
          <div class="col-md-4">
            <label class="form-label fw-semibold" for="fechaInicio">Fecha de inicio *</label>
            <input id="fechaInicio" type="datetime-local" class="form-control" formControlName="fechaInicio" />
            @if (invalido('fechaInicio')) {
              <small class="text-danger">La fecha de inicio es obligatoria.</small>
            }
          </div>
          <div class="col-md-4">
            <label class="form-label fw-semibold" for="fechaFin">Fecha de fin</label>
            <input id="fechaFin" type="datetime-local" class="form-control" formControlName="fechaFin" />
            @if (formulario.hasError('rangoFechas') && formulario.get('fechaFin')?.dirty) {
              <small class="text-danger">La fecha de fin no puede ser anterior al inicio.</small>
            }
          </div>
          <div class="col-md-4">
            <label class="form-label fw-semibold" for="estado">Estado *</label>
            <select id="estado" class="form-select" formControlName="estado">
              @for (estado of estados; track estado) {
                <option [value]="estado">{{ estado.replaceAll('_', ' ') }}</option>
              }
            </select>
          </div>
        </div>

        <div class="mb-3">
          <label class="form-label fw-semibold" for="observaciones">Observaciones</label>
          <textarea
            id="observaciones"
            class="form-control"
            rows="2"
            formControlName="observaciones"
            maxlength="500"
          ></textarea>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-light" (click)="cerrarModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary fw-semibold" [disabled]="guardando()">
            @if (guardando()) {
              <span class="spinner-border spinner-border-sm me-2"></span>
            }
            {{ editando() ? 'Guardar cambios' : 'Registrar mantenimiento' }}
          </button>
        </div>
      </form>
    </app-modal>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      titulo="Eliminar mantenimiento"
      [mensaje]="'¿Eliminar el mantenimiento ' + (seleccionado()?.descripcion || '') + '?'"
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class MantenimientosComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly mantenimientoService = inject(MantenimientoService);
  private readonly incidenciaService = inject(IncidenciaService);
  private readonly tecnicoService = inject(TecnicoService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly estados = ESTADOS_MANTENIMIENTO;

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly mantenimientos = signal<Mantenimiento[]>([]);
  readonly incidencias = signal<Incidencia[]>([]);
  readonly tecnicos = signal<Tecnico[]>([]);
  readonly filtro = signal('');
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<Mantenimiento | null>(null);
  readonly seleccionado = signal<Mantenimiento | null>(null);

  readonly formulario = this.fb.nonNullable.group(
    {
      descripcion: ['', [Validators.required, Validators.maxLength(1000)]],
      incidenciaId: [null as number | null, [Validators.required]],
      tecnicoId: [null as number | null, [Validators.required]],
      fechaInicio: ['', [Validators.required]],
      fechaFin: [''],
      estado: ['PROGRAMADO', [Validators.required]],
      observaciones: ['', [Validators.maxLength(500)]],
    },
    { validators: [rangoFechasValidator] },
  );

  readonly enEjecucion = computed(
    () =>
      this.mantenimientos().filter((m) =>
        ['EN_EJECUCION', 'EN_PROGRESO'].includes((m.estado || '').toUpperCase()),
      ).length,
  );

  readonly filtrados = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    if (!texto) {
      return this.mantenimientos();
    }
    return this.mantenimientos().filter((m) =>
      [
        m.descripcion,
        m.estado,
        m.tecnico?.nombre ?? '',
        m.tecnico?.apellido ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(texto),
    );
  });

  ngOnInit(): void {
    this.cargar();
  }

  contarPorEstado(estado: string): number {
    return this.mantenimientos().filter((m) => (m.estado || '').toUpperCase() === estado).length;
  }

  invalido(campo: 'descripcion' | 'incidenciaId' | 'tecnicoId' | 'fechaInicio'): boolean {
    const control = this.formulario.get(campo);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(): void {
    this.editando.set(null);
    this.formulario.reset({
      descripcion: '',
      incidenciaId: null,
      tecnicoId: null,
      fechaInicio: '',
      fechaFin: '',
      estado: 'PROGRAMADO',
      observaciones: '',
    });
    this.modalAbierto.set(true);
  }

  abrirEditar(mant: Mantenimiento): void {
    this.editando.set(mant);
    this.formulario.reset({
      descripcion: mant.descripcion,
      incidenciaId: mant.incidencia?.id ?? null,
      tecnicoId: mant.tecnico?.id ?? null,
      fechaInicio: this.aInputDatetime(mant.fechaInicio),
      fechaFin: this.aInputDatetime(mant.fechaFin),
      estado: (mant.estado || 'PROGRAMADO').toUpperCase(),
      observaciones: mant.observaciones ?? '',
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

    const valores = this.formulario.getRawValue();
    const payload: Mantenimiento = {
      descripcion: valores.descripcion,
      fechaInicio: this.aApiDatetime(valores.fechaInicio),
      fechaFin: valores.fechaFin ? this.aApiDatetime(valores.fechaFin) : null,
      estado: valores.estado,
      observaciones: valores.observaciones,
      incidencia: { id: valores.incidenciaId! } as Incidencia,
      tecnico: { id: valores.tecnicoId! } as Tecnico,
    };

    this.guardando.set(true);
    const enEdicion = this.editando();

    const peticion = enEdicion
      ? this.mantenimientoService.actualizar(enEdicion.id!, { ...payload, id: enEdicion.id })
      : this.mantenimientoService.crear(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success(enEdicion ? 'Mantenimiento actualizado' : 'Mantenimiento registrado');
        this.cerrarModal();
        this.cargar();
      },
      error: () => {
        // El errorInterceptor ya muestra el mensaje; aquí solo restauramos el estado.
        this.guardando.set(false);
      },
    });
  }

  pedirEliminar(mant: Mantenimiento): void {
    this.seleccionado.set(mant);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const mant = this.seleccionado();
    if (!mant?.id) {
      return;
    }
    this.mantenimientoService.eliminar(mant.id).subscribe({
      next: () => {
        this.confirmarAbierto.set(false);
        this.seleccionado.set(null);
        this.toast.success('Mantenimiento eliminado');
        this.cargar();
      },
      error: () => this.confirmarAbierto.set(false),
    });
  }

  private aApiDatetime(valor: string): string {
    return valor.length === 16 ? `${valor}:00` : valor;
  }

  private aInputDatetime(valor?: string | null): string {
    if (!valor) {
      return '';
    }
    return valor.slice(0, 16);
  }

  private cargar(): void {
    this.cargando.set(true);
    this.mantenimientoService.listar().subscribe({
      next: (datos) => {
        this.mantenimientos.set(datos);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });

    this.incidenciaService.listar().subscribe({
      next: (datos) => this.incidencias.set(datos),
      error: () => undefined,
    });

    this.tecnicoService.listar().subscribe({
      next: (datos) => this.tecnicos.set(datos),
      error: () => undefined,
    });
  }
}
