import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of, switchMap, throwError } from 'rxjs';
import { Rol, Usuario } from '../../core/models/usuario.model';
import { UsuarioService } from '../../core/services/usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { extraerMensajeError } from '../../core/util/error.util';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { TablaComponent } from '../../shared/components/tabla/tabla.component';

@Component({
  selector: 'app-usuarios',
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    ModalComponent,
    ConfirmDialogComponent,
    SpinnerComponent,
    TablaComponent,
  ],
  template: `
    <app-page-header
      titulo="Usuarios del Sistema"
      subtitulo="Administración de cuentas y roles de acceso a la plataforma."
    >
      <button type="button" class="btn btn-primary fw-semibold" (click)="abrirCrear()">
        + Nuevo usuario
      </button>
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      <app-tabla
        [filtro]="filtro()"
        (filtroChange)="filtro.set($event)"
        [total]="filtrados().length"
        etiquetaTotal="usuarios"
        placeholder="Buscar por nombre, correo o rol..."
      >
        <thead>
          <tr>
        <th>ID</th>
        <th>Nombre</th>
        <th>Correo</th>
        <th>Rol</th>
        <th class="text-end">Acciones</th>
          </tr>
        </thead>
        <tbody>
          @for (usuario of filtrados(); track usuario.id) {
        <tr>
          <td class="text-muted">USR-{{ usuario.id }}</td>
          <td class="fw-medium">{{ usuario.nombre }}</td>
          <td>{{ usuario.correo }}</td>
          <td>
            <span class="badge rounded-pill" [class]="claseRol(usuario.rol)">
              {{ usuario.rol || 'USER' }}
            </span>
          </td>
          <td class="text-end text-nowrap">
            <button class="btn btn-sm btn-outline-primary me-1" (click)="abrirEditar(usuario)">
              Editar
            </button>
            <button class="btn btn-sm btn-outline-danger" (click)="pedirEliminar(usuario)">
              Eliminar
            </button>
          </td>
        </tr>
          } @empty {
        <tr>
          <td colspan="5" class="text-center text-muted py-5">
            No hay usuarios que coincidan con la búsqueda.
          </td>
        </tr>
          }
        </tbody>
      </app-tabla>
    }

    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar usuario' : 'Nuevo usuario'"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="mb-3">
          <label class="form-label fw-semibold" for="nombre">Nombre *</label>
          <input id="nombre" type="text" class="form-control" formControlName="nombre" maxlength="150" />
          @if (invalido('nombre')) {
            <small class="text-danger">El nombre es obligatorio.</small>
          }
        </div>

        <div class="mb-3">
          <label class="form-label fw-semibold" for="correo">Correo *</label>
          <input id="correo" type="email" class="form-control" formControlName="correo" maxlength="150" />
          @if (invalido('correo')) {
            <small class="text-danger">Ingresa un correo válido.</small>
          }
          @if (editando()) {
            <small class="text-muted">
              El correo identifica la cuenta en el servicio de autenticación y no se puede cambiar.
            </small>
          }
        </div>

        @if (!editando()) {
          <div class="mb-3">
            <label class="form-label fw-semibold" for="password">Contraseña temporal *</label>
            <input
              id="password"
              type="password"
              class="form-control"
              formControlName="password"
              autocomplete="new-password"
            />
            @if (invalido('password')) {
              <small class="text-danger">La contraseña debe tener al menos 6 caracteres.</small>
            }
            <small class="text-muted">
              Se crea la cuenta en el servicio de autenticación con esta contraseña.
            </small>
          </div>
        }

        <div class="mb-3">
          <label class="form-label fw-semibold" for="rol">Rol *</label>
          <select id="rol" class="form-select" formControlName="rol">
            @for (rol of roles; track rol) {
              <option [value]="rol">{{ rol }}</option>
            }
          </select>
          <small class="text-muted">
            USER: reporta incidencias. TECNICO: gestiona incidencias y mantenimientos. ADMIN: control total.
          </small>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-light" (click)="cerrarModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary fw-semibold" [disabled]="guardando()">
            @if (guardando()) {
              <span class="spinner-border spinner-border-sm me-2"></span>
            }
            {{ editando() ? 'Guardar cambios' : 'Registrar usuario' }}
          </button>
        </div>
      </form>
    </app-modal>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      titulo="Eliminar usuario"
      [mensaje]="'¿Eliminar al usuario ' + (seleccionado()?.nombre || '') + '?'"
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class UsuariosComponent implements OnInit {
  private readonly usuarioService = inject(UsuarioService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly roles: Rol[] = ['USER', 'TECNICO', 'ADMIN'];

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly usuarios = signal<Usuario[]>([]);
  readonly filtro = signal('');
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<Usuario | null>(null);
  readonly seleccionado = signal<Usuario | null>(null);

  readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rol: ['USER' as Rol, [Validators.required]],
  });

  readonly filtrados = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    if (!texto) {
      return this.usuarios();
    }
    return this.usuarios().filter((u) =>
      [u.nombre, u.correo, u.rol ?? ''].join(' ').toLowerCase().includes(texto),
    );
  });

  ngOnInit(): void {
    this.cargar();
  }

  claseRol(rol?: Rol): string {
    switch (rol) {
      case 'ADMIN':
        return 'text-bg-danger';
      case 'TECNICO':
        return 'text-bg-info';
      default:
        return 'text-bg-secondary';
    }
  }

  invalido(campo: 'nombre' | 'correo' | 'password'): boolean {
    const control = this.formulario.get(campo);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(): void {
    this.editando.set(null);
    this.formulario.reset({ nombre: '', correo: '', password: '', rol: 'USER' });
    this.formulario.get('password')?.enable();
    this.formulario.get('correo')?.enable();
    this.modalAbierto.set(true);
  }

  abrirEditar(usuario: Usuario): void {
    this.editando.set(usuario);
    this.formulario.reset({
      nombre: usuario.nombre,
      correo: usuario.correo,
      password: '',
      rol: (usuario.rol || 'USER') as Rol,
    });
    // La contraseña solo se define al crear la cuenta y el correo identifica
    // la credencial en Supabase, por lo que no se editan.
    this.formulario.get('password')?.disable();
    this.formulario.get('correo')?.disable();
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

    const { nombre, correo, password, rol } = this.formulario.getRawValue();
    this.guardando.set(true);
    const enEdicion = this.editando();

    if (enEdicion) {
      this.usuarioService
        .actualizar(enEdicion.id!, { id: enEdicion.id, nombre, correo, rol })
        .subscribe({
          next: () => this.finalizar('Usuario actualizado'),
          error: () => this.guardando.set(false),
        });
      return;
    }

    // Alta real: crea la credencial (Supabase vía /auth/register) y luego aplica el rol.
    // /auth/register está excluido del errorInterceptor, por eso avisamos aquí.
    this.usuarioService
      .registrar({ nombre, email: correo, password })
      .pipe(
        catchError((err) => {
          this.toast.error(extraerMensajeError(err));
          return throwError(() => err);
        }),
        switchMap(() => this.usuarioService.listar()),
        switchMap((usuarios) => {
          const creado = usuarios.find(
            (u) => u.correo.toLowerCase() === correo.toLowerCase(),
          );
          if (!creado?.id) {
            return throwError(
              () => new Error('Usuario creado, pero no se pudo asignar el rol. Edítalo manualmente.'),
            );
          }
          if (rol === (creado.rol ?? 'USER')) {
            return of(creado);
          }
          return this.usuarioService.actualizar(creado.id, { nombre, correo, rol });
        }),
      )
      .subscribe({
        next: () => this.finalizar('Usuario registrado'),
        error: (err: unknown) => {
          this.guardando.set(false);
          // Los errores HTTP ya los mostró el interceptor; los de negocio locales no.
          if (!(err instanceof HttpErrorResponse)) {
            this.toast.error(
              err instanceof Error ? err.message : 'No se pudo registrar el usuario.',
            );
          }
        },
      });
  }

  pedirEliminar(usuario: Usuario): void {
    this.seleccionado.set(usuario);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const usuario = this.seleccionado();
    if (!usuario?.id) {
      return;
    }
    this.usuarioService.eliminar(usuario.id).subscribe({
      next: () => {
        this.confirmarAbierto.set(false);
        this.seleccionado.set(null);
        this.toast.success('Usuario eliminado');
        this.cargar();
      },
      error: () => this.confirmarAbierto.set(false),
    });
  }

  private finalizar(mensaje: string): void {
    this.guardando.set(false);
    this.toast.success(mensaje);
    this.cerrarModal();
    this.cargar();
  }

  private cargar(): void {
    this.cargando.set(true);
    this.usuarioService.listar().subscribe({
      next: (datos) => {
        this.usuarios.set(datos);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }
}
