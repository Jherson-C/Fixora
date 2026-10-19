import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Tecnico } from '../../core/models/tecnico.model';
import { AuthService } from '../../core/services/auth.service';
import { TecnicoService } from '../../core/services/tecnico.service';
import { ToastService } from '../../core/services/toast.service';
import { extraerMensajeError } from '../../core/util/error.util';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

@Component({
  selector: 'app-tecnicos',
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    ModalComponent,
    ConfirmDialogComponent,
    SpinnerComponent,
  ],
  template: `
    <app-page-header
      titulo="Equipo Técnico"
      subtitulo="Catálogo de técnicos disponibles para la atención de incidencias y mantenimientos."
    >
      @if (auth.esAdmin()) {
        <button type="button" class="btn btn-primary fw-semibold" (click)="abrirCrear()">
          + Nuevo técnico
        </button>
      }
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      <div class="card border-0 shadow-sm">
        <div
          class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
        >
          <input
            type="search"
            class="form-control"
            style="max-width: 22rem"
            placeholder="Buscar por nombre, especialidad o correo..."
            [value]="filtro()"
            (input)="filtro.set($any($event.target).value)"
          />
          <span class="badge text-bg-light border">{{ filtrados().length }} técnicos</span>
        </div>

        <div class="table-responsive">
          <table class="table align-middle mb-0 fixora-tabla">
            <thead>
              <tr>
                <th>ID</th>
                <th>Técnico</th>
                <th>Especialidad</th>
                <th>Correo</th>
                <th>Teléfono</th>
                <th class="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (tecnico of filtrados(); track tecnico.id) {
                <tr>
                  <td class="text-muted">TEC-{{ tecnico.id }}</td>
                  <td class="fw-medium">{{ tecnico.nombre }} {{ tecnico.apellido }}</td>
                  <td>{{ tecnico.especialidad }}</td>
                  <td>{{ tecnico.correo }}</td>
                  <td>{{ tecnico.telefono }}</td>
                  <td class="text-end text-nowrap">
                    @if (auth.esAdmin()) {
                      <button class="btn btn-sm btn-outline-primary me-1" (click)="abrirEditar(tecnico)">
                        Editar
                      </button>
                      <button class="btn btn-sm btn-outline-danger" (click)="pedirEliminar(tecnico)">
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
                    No hay técnicos que coincidan con la búsqueda.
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
      [titulo]="editando() ? 'Editar técnico' : 'Nuevo técnico'"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="row g-3 mb-3">
          <div class="col-md-6">
            <label class="form-label fw-semibold" for="nombre">Nombre *</label>
            <input id="nombre" type="text" class="form-control" formControlName="nombre" maxlength="100" />
            @if (invalido('nombre')) {
              <small class="text-danger">El nombre es obligatorio.</small>
            }
          </div>
          <div class="col-md-6">
            <label class="form-label fw-semibold" for="apellido">Apellido *</label>
            <input id="apellido" type="text" class="form-control" formControlName="apellido" maxlength="100" />
            @if (invalido('apellido')) {
              <small class="text-danger">El apellido es obligatorio.</small>
            }
          </div>
        </div>

        <div class="mb-3">
          <label class="form-label fw-semibold" for="especialidad">Especialidad *</label>
          <input
            id="especialidad"
            type="text"
            class="form-control"
            formControlName="especialidad"
            maxlength="100"
            placeholder="Ej. Redes, Base de datos, Seguridad..."
          />
          @if (invalido('especialidad')) {
            <small class="text-danger">La especialidad es obligatoria.</small>
          }
        </div>

        <div class="row g-3 mb-3">
          <div class="col-md-7">
            <label class="form-label fw-semibold" for="correo">Correo *</label>
            <input id="correo" type="email" class="form-control" formControlName="correo" maxlength="150" />
            @if (invalido('correo')) {
              <small class="text-danger">Ingresa un correo válido.</small>
            }
          </div>
          <div class="col-md-5">
            <label class="form-label fw-semibold" for="telefono">Teléfono *</label>
            <input
              id="telefono"
              type="text"
              class="form-control"
              formControlName="telefono"
              maxlength="9"
              placeholder="999999999"
            />
            @if (invalido('telefono')) {
              <small class="text-danger">El teléfono debe tener exactamente 9 dígitos.</small>
            }
          </div>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-light" (click)="cerrarModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary fw-semibold" [disabled]="guardando()">
            @if (guardando()) {
              <span class="spinner-border spinner-border-sm me-2"></span>
            }
            {{ editando() ? 'Guardar cambios' : 'Registrar técnico' }}
          </button>
        </div>
      </form>
    </app-modal>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      titulo="Eliminar técnico"
      [mensaje]="'¿Eliminar a ' + (seleccionado()?.nombre || '') + ' ' + (seleccionado()?.apellido || '') + '?'"
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class TecnicosComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly tecnicoService = inject(TecnicoService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly tecnicos = signal<Tecnico[]>([]);
  readonly filtro = signal('');
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<Tecnico | null>(null);
  readonly seleccionado = signal<Tecnico | null>(null);

  readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellido: ['', [Validators.required, Validators.maxLength(100)]],
    especialidad: ['', [Validators.required, Validators.maxLength(100)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    telefono: ['', [Validators.required, Validators.pattern(/^\d{9}$/)]],
  });

  readonly filtrados = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    if (!texto) {
      return this.tecnicos();
    }
    return this.tecnicos().filter((t) =>
      [t.nombre, t.apellido, t.especialidad, t.correo].join(' ').toLowerCase().includes(texto),
    );
  });

  ngOnInit(): void {
    this.cargar();
  }

  invalido(campo: 'nombre' | 'apellido' | 'especialidad' | 'correo' | 'telefono'): boolean {
    const control = this.formulario.get(campo);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(): void {
    this.editando.set(null);
    this.formulario.reset({
      nombre: '',
      apellido: '',
      especialidad: '',
      correo: '',
      telefono: '',
    });
    this.modalAbierto.set(true);
  }

  abrirEditar(tecnico: Tecnico): void {
    this.editando.set(tecnico);
    this.formulario.reset({
      nombre: tecnico.nombre,
      apellido: tecnico.apellido,
      especialidad: tecnico.especialidad,
      correo: tecnico.correo,
      telefono: tecnico.telefono,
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

    const payload = this.formulario.getRawValue();
    this.guardando.set(true);
    const enEdicion = this.editando();

    const peticion = enEdicion
      ? this.tecnicoService.actualizar(enEdicion.id!, { ...payload, id: enEdicion.id })
      : this.tecnicoService.crear(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success(enEdicion ? 'Técnico actualizado' : 'Técnico registrado');
        this.cerrarModal();
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        this.toast.error(extraerMensajeError(err));
      },
    });
  }

  pedirEliminar(tecnico: Tecnico): void {
    this.seleccionado.set(tecnico);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const tecnico = this.seleccionado();
    if (!tecnico?.id) {
      return;
    }
    this.tecnicoService.eliminar(tecnico.id).subscribe({
      next: () => {
        this.confirmarAbierto.set(false);
        this.seleccionado.set(null);
        this.toast.success('Técnico eliminado');
        this.cargar();
      },
      error: () => this.confirmarAbierto.set(false),
    });
  }

  private cargar(): void {
    this.cargando.set(true);
    this.tecnicoService.listar().subscribe({
      next: (datos) => {
        this.tecnicos.set(datos);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }
}
