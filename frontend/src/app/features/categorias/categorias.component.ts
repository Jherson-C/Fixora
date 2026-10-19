import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoriaInfraestructura } from '../../core/models/categoria-infraestructura.model';
import { AuthService } from '../../core/services/auth.service';
import { CategoriaInfraestructuraService } from '../../core/services/categoria-infraestructura.service';
import { ToastService } from '../../core/services/toast.service';
import { extraerMensajeError } from '../../core/util/error.util';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

@Component({
  selector: 'app-categorias',
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    ModalComponent,
    ConfirmDialogComponent,
    SpinnerComponent,
  ],
  template: `
    <app-page-header
      titulo="Categorías de Infraestructura"
      subtitulo="Clasificación de los activos tecnológicos de la organización."
    >
      @if (auth.esAdmin()) {
        <button type="button" class="btn btn-primary fw-semibold" (click)="abrirCrear()">
          + Nueva categoría
        </button>
      }
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      <div class="row g-3">
        @for (categoria of filtradas(); track categoria.id) {
          <div class="col-12 col-md-6 col-xl-4">
            <div class="card border-0 shadow-sm h-100">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                  <h3 class="h6 fw-bold mb-1">{{ categoria.nombre }}</h3>
                  <span
                    class="badge rounded-pill"
                    [class]="categoria.estadoActivo ? 'text-bg-success' : 'text-bg-secondary'"
                  >
                    {{ categoria.estadoActivo ? 'Activa' : 'Inactiva' }}
                  </span>
                </div>
                <p class="text-muted small mb-3">{{ categoria.descripcion || 'Sin descripción' }}</p>

                @if (auth.esAdmin()) {
                  <div class="d-flex gap-2">
                    <button class="btn btn-sm btn-outline-primary" (click)="abrirEditar(categoria)">
                      Editar
                    </button>
                    <button class="btn btn-sm btn-outline-danger" (click)="pedirEliminar(categoria)">
                      Eliminar
                    </button>
                  </div>
                }
              </div>
            </div>
          </div>
        } @empty {
          <div class="col-12">
            <div class="card border-0 shadow-sm">
              <div class="card-body text-center text-muted py-5">
                No hay categorías registradas.
              </div>
            </div>
          </div>
        }
      </div>
    }

    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar categoría' : 'Nueva categoría'"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="mb-3">
          <label class="form-label fw-semibold" for="nombre">Nombre *</label>
          <input
            id="nombre"
            type="text"
            class="form-control"
            formControlName="nombre"
            maxlength="100"
            placeholder="Ej. Servidores, Redes, Almacenamiento..."
          />
          @if (invalido('nombre')) {
            <small class="text-danger">El nombre es obligatorio (máx. 100 caracteres).</small>
          }
        </div>

        <div class="mb-3">
          <label class="form-label fw-semibold" for="descripcion">Descripción</label>
          <textarea
            id="descripcion"
            class="form-control"
            rows="2"
            formControlName="descripcion"
            maxlength="255"
          ></textarea>
        </div>

        <div class="form-check form-switch mb-2">
          <input id="estadoActivo" class="form-check-input" type="checkbox" formControlName="estadoActivo" />
          <label class="form-check-label" for="estadoActivo">Categoría activa</label>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-light" (click)="cerrarModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary fw-semibold" [disabled]="guardando()">
            {{ editando() ? 'Guardar cambios' : 'Registrar categoría' }}
          </button>
        </div>
      </form>
    </app-modal>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      titulo="Eliminar categoría"
      [mensaje]="'¿Eliminar la categoría ' + (seleccionada()?.nombre || '') + '?'"
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class CategoriasComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly categoriaService = inject(CategoriaInfraestructuraService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly categorias = signal<CategoriaInfraestructura[]>([]);
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<CategoriaInfraestructura | null>(null);
  readonly seleccionada = signal<CategoriaInfraestructura | null>(null);

  readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: ['', [Validators.maxLength(255)]],
    estadoActivo: [true, [Validators.required]],
  });

  readonly filtradas = computed(() => this.categorias());

  ngOnInit(): void {
    this.cargar();
  }

  invalido(campo: 'nombre'): boolean {
    const control = this.formulario.get(campo);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(): void {
    this.editando.set(null);
    this.formulario.reset({ nombre: '', descripcion: '', estadoActivo: true });
    this.modalAbierto.set(true);
  }

  abrirEditar(categoria: CategoriaInfraestructura): void {
    this.editando.set(categoria);
    this.formulario.reset({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion ?? '',
      estadoActivo: !!categoria.estadoActivo,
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
      ? this.categoriaService.actualizar(enEdicion.id!, { ...payload, id: enEdicion.id })
      : this.categoriaService.crear(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success(enEdicion ? 'Categoría actualizada' : 'Categoría registrada');
        this.cerrarModal();
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        this.toast.error(extraerMensajeError(err));
      },
    });
  }

  pedirEliminar(categoria: CategoriaInfraestructura): void {
    this.seleccionada.set(categoria);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const categoria = this.seleccionada();
    if (!categoria?.id) {
      return;
    }
    this.categoriaService.eliminar(categoria.id).subscribe({
      next: () => {
        this.confirmarAbierto.set(false);
        this.seleccionada.set(null);
        this.toast.success('Categoría eliminada');
        this.cargar();
      },
      error: () => this.confirmarAbierto.set(false),
    });
  }

  private cargar(): void {
    this.cargando.set(true);
    this.categoriaService.listar().subscribe({
      next: (datos) => {
        this.categorias.set(datos);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }
}
