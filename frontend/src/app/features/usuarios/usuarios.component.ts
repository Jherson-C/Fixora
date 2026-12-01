import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, of, switchMap, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ComentarioIncidencia } from '../../core/models/comentario-incidencia.model';
import { Incidencia } from '../../core/models/incidencia.model';
import { Rol, Usuario } from '../../core/models/usuario.model';
import { AuthService } from '../../core/services/auth.service';
import { ComentarioIncidenciaService } from '../../core/services/comentario-incidencia.service';
import { IncidenciaService } from '../../core/services/incidencia.service';
import { ToastService } from '../../core/services/toast.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { extraerMensajeError } from '../../core/util/error.util';
import { Tono, codigo, incidenciaActiva, iniciales, tono, tonoAvatar } from '../../core/util/constantes';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent, NombreIcono } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ModalComponent, PIE_MODAL } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { Paginador, PaginadorComponent } from '../../shared/components/paginador/paginador.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

interface RolMeta {
  valor: Rol;
  etiqueta: string;
  plural: string;
  descripcion: string;
  tono: Tono;
  icono: NombreIcono;
}

const ROLES: RolMeta[] = [
  { valor: 'USER', etiqueta: 'Usuario', plural: 'Reportantes', descripcion: 'Reporta incidencias y comenta.', tono: 'gris', icono: 'usuario' },
  { valor: 'TECNICO', etiqueta: 'Técnico', plural: 'Técnicos', descripcion: 'Cambia estados, edita mantenimientos y registra materiales.', tono: 'azul', icono: 'casco' },
  { valor: 'ADMIN', etiqueta: 'Administrador', plural: 'Administradores', descripcion: 'Control total: inventario, personas y eliminaciones.', tono: 'violeta', icono: 'escudo' },
];

@Component({
  selector: 'app-usuarios',
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    ModalComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    KpiCardComponent,
    IconComponent,
    PaginadorComponent,
    SpinnerComponent,
  ],
  template: `
    <app-page-header
      seccion="Personas"
      titulo="Usuarios y Roles"
      subtitulo="Cuentas con acceso a la plataforma. Asigna el rol adecuado a cada persona registrada."
    >
      @if (auth.esAdmin()) {
        <button type="button" class="btn btn-secondary" (click)="abrirCrear()">
          <app-icon nombre="mas" [tamano]="16" /> Nuevo usuario
        </button>
      }
    </app-page-header>

    @if (!auth.esAdmin()) {
      <div class="card">
        <app-empty-state
          icono="candado"
          titulo="Acceso restringido"
          mensaje="La gestión de usuarios y roles está disponible solo para administradores. Si necesitas más permisos, solicítalo a un administrador."
        />
      </div>
    } @else {
      <app-spinner [cargando]="cargando()" />

      @if (!cargando()) {
        <section class="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <app-kpi-card etiqueta="Total de cuentas" [valor]="usuarios().length" icono="usuarios" tono="azul">
            <ng-container pie><span>Con acceso a la plataforma</span></ng-container>
          </app-kpi-card>
          @for (r of roles; track r.valor) {
            <app-kpi-card [etiqueta]="r.plural" [valor]="contarRol(r.valor)" [icono]="r.icono" [tono]="r.tono">
              <ng-container pie><span>{{ r.descripcion }}</span></ng-container>
            </app-kpi-card>
          }
        </section>

        <section class="card overflow-hidden">
          <div class="flex flex-wrap items-center gap-2.5 border-b border-slate-300/40 p-4">
            <div class="tabs" role="tablist">
              <button type="button" role="tab" class="tab" [attr.aria-selected]="filtroRol() === ''" (click)="filtroRol.set(''); pag.reiniciar()">
                Todos <span class="tab-count">{{ usuarios().length }}</span>
              </button>
              @for (r of roles; track r.valor) {
                <button type="button" role="tab" class="tab" [attr.aria-selected]="filtroRol() === r.valor" (click)="filtroRol.set(r.valor); pag.reiniciar()">
                  {{ r.etiqueta }} <span class="tab-count">{{ contarRol(r.valor) }}</span>
                </button>
              }
            </div>
            <label class="relative min-w-52 flex-1 sm:ml-auto sm:max-w-sm">
              <app-icon nombre="buscar" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <input type="search" class="input pl-9" placeholder="Buscar por nombre o correo…" aria-label="Buscar usuarios" [value]="filtro()" (input)="filtro.set($any($event.target).value); pag.reiniciar()" />
            </label>
          </div>

          @if (filtrados().length) {
            <div class="relative overflow-x-auto">
              <table class="w-full border-separate border-spacing-0 text-[13.5px]">
                <thead>
                  <tr>
                    <th class="th">ID</th>
                    <th class="th">Usuario</th>
                    <th class="th">Rol</th>
                    <th class="th text-right">Incidencias reportadas</th>
                    <th class="th text-right">Comentarios</th>
                    <th class="th text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody class="[&>tr:last-child>td]:border-b-0">
                  @for (u of pag.items(); track u.id) {
                    <tr>
                      <td class="td"><span class="code">{{ codigo('USR', u.id) }}</span></td>
                      <td class="td">
                        <span class="flex items-center gap-3">
                          <span class="grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ring-1 ring-inset" [class]="tono(tonoAvatar(u.nombre)).tile">{{ iniciales(u.nombre) }}</span>
                          <span class="min-w-0">
                            <span class="flex items-center gap-1.5 font-semibold text-slate-900">
                              {{ u.nombre }}
                              @if (esYo(u)) {
                                <span class="badge badge-sm bg-indigo-50 text-indigo-700 ring-indigo-200">Tú</span>
                              }
                            </span>
                            <span class="block text-[12.5px] text-slate-500">{{ u.correo }}</span>
                          </span>
                        </span>
                      </td>
                      <td class="td">
                        <span class="badge" [class]="tono(rol(u.rol).tono).badge">
                          <app-icon [nombre]="rol(u.rol).icono" [tamano]="13" />{{ rol(u.rol).etiqueta }}
                        </span>
                      </td>
                      <td class="td text-right">
                        <span class="block font-semibold text-slate-900 tabular-nums">{{ reportadas(u).total }}</span>
                        <span class="block text-[12.5px] text-slate-500">{{ reportadas(u).activas }} activas</span>
                      </td>
                      <td class="td text-right tabular-nums">{{ comentariosDe(u) }}</td>
                      <td class="td text-right whitespace-nowrap">
                        <div class="inline-flex gap-0.5">
                          <button type="button" class="btn-icon" title="Editar rol y datos" (click)="abrirEditar(u)"><app-icon nombre="editar" [tamano]="16" /></button>
                          <button
                            type="button"
                            class="btn-icon btn-icon-danger"
                            [title]="esYo(u) ? 'No puedes eliminar tu propia cuenta' : 'Eliminar'"
                            [disabled]="esYo(u)"
                            (click)="pedirEliminar(u)"
                          >
                            <app-icon nombre="eliminar" [tamano]="16" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <app-paginador [paginador]="pag" entidad="usuarios" />
          } @else {
            <app-empty-state icono="usuarios" titulo="Sin coincidencias" mensaje="No hay usuarios que coincidan con la búsqueda." />
          }
        </section>
      }
    }

    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar usuario' : 'Nuevo usuario'"
      [codigo]="editando() ? codigo('USR', editando()!.id) : ''"
      [subtitulo]="editando() ? 'Actualiza los datos y el nivel de acceso.' : 'Crea un perfil local y asígnale un rol.'"
      icono="usuario"
      tono="violeta"
      tamano="lg"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        @if (!editando()) {
          <div class="mb-5 flex items-start gap-3 rounded-xl bg-indigo-50 p-3.5 text-[13px] text-slate-700 ring-1 ring-indigo-200">
            <app-icon nombre="info" [tamano]="16" class="mt-0.5 text-indigo-600" />
            <p>
              <strong class="text-slate-900">Se crea una cuenta de acceso real.</strong>
              Comparte la contraseña temporal con la persona por un canal seguro y pídele que la cambie al ingresar.
            </p>
          </div>
        }

        <div class="divide-y divide-slate-200 [&>section]:py-5 [&>section:first-child]:pt-0">
          <section>
            <h3 class="section-title"><app-icon nombre="usuario" [tamano]="15" class="text-indigo-600" /> Datos de la cuenta</h3>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="field-label" for="nombre">Nombre completo <span class="req">*</span></label>
                <input id="nombre" class="input" formControlName="nombre" maxlength="150" placeholder="Ej. Adrián Vega" />
                @if (invalido('nombre')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> El nombre es obligatorio.</p>
                }
              </div>
              <div>
                <label class="field-label" for="correo">Correo <span class="req">*</span></label>
                <div class="relative">
                  <app-icon nombre="correo" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                  <input id="correo" type="email" class="input pl-9" formControlName="correo" maxlength="150" placeholder="usuario@organizacion.com" />
                </div>
                @if (formulario.controls.correo.hasError('duplicado')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Ese correo ya está registrado.</p>
                } @else if (invalido('correo')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Ingresa un correo válido.</p>
                } @else if (editando()) {
                  <p class="hint-text">El correo está vinculado a la cuenta de acceso y no se puede cambiar.</p>
                }
              </div>
              @if (!editando()) {
                <div class="sm:col-span-2">
                  <label class="field-label" for="password">Contraseña temporal <span class="req">*</span></label>
                  <div class="relative">
                    <app-icon nombre="candado" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                    <input id="password" type="password" class="input pl-9" formControlName="password" autocomplete="new-password" placeholder="Mínimo 6 caracteres" />
                  </div>
                  @if (invalido('password')) {
                    <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> La contraseña debe tener al menos 6 caracteres.</p>
                  }
                </div>
              }
            </div>
          </section>

          <section>
            <h3 class="section-title">
              <app-icon nombre="escudo" [tamano]="15" class="text-indigo-600" /> Rol y permisos
              @if (editando() && esYo(editando()!)) {
                <span class="ml-auto font-medium tracking-normal normal-case">No puedes cambiar tu propio rol</span>
              }
            </h3>
            <div class="grid gap-2 sm:grid-cols-3">
              @for (r of roles; track r.valor) {
                <label
                  class="flex flex-col gap-1 rounded-xl p-3.5 ring-1 transition"
                  [class]="formulario.controls.rol.value === r.valor ? tono(r.tono).selected : 'bg-slate-500/5 ring-slate-300/60 hover:ring-slate-400/70'"
                  [class.opacity-50]="formulario.controls.rol.disabled"
                >
                  <input type="radio" class="sr-only" formControlName="rol" [value]="r.valor" />
                  <span class="flex items-center gap-2 text-[13px] font-semibold text-slate-900"><app-icon [nombre]="r.icono" [tamano]="15" [class]="tono(r.tono).text" />{{ r.etiqueta }}</span>
                  <span class="text-[11.5px] leading-snug text-slate-500">{{ r.descripcion }}</span>
                </label>
              }
            </div>
          </section>
        </div>

        <footer [class]="pie">
          <small class="text-xs text-slate-500"><span class="req">*</span> Campos obligatorios</small>
          <div class="ml-auto flex gap-2">
            <button type="button" class="btn btn-secondary" (click)="cerrarModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="guardando()">
              @if (guardando()) {
                <span class="spinner"></span>
              }
              {{ editando() ? 'Guardar cambios' : 'Crear cuenta' }}
            </button>
          </div>
        </footer>
      </form>
    </app-modal>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      [procesando]="eliminando()"
      titulo="Eliminar usuario"
      [mensaje]="'¿Eliminar a ' + (seleccionado()?.nombre || '') + '?'"
      [detalle]="avisoEliminar()"
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class UsuariosComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly incidenciaService = inject(IncidenciaService);
  private readonly comentarioService = inject(ComentarioIncidenciaService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly roles = ROLES;
  readonly codigo = codigo;
  readonly tono = tono;
  readonly pie = PIE_MODAL;
  readonly iniciales = iniciales;
  readonly tonoAvatar = tonoAvatar;

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly eliminando = signal(false);
  readonly usuarios = signal<Usuario[]>([]);
  readonly incidencias = signal<Incidencia[]>([]);
  readonly comentarios = signal<ComentarioIncidencia[]>([]);
  readonly filtro = signal('');
  readonly filtroRol = signal<Rol | ''>('');
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<Usuario | null>(null);
  readonly seleccionado = signal<Usuario | null>(null);

  readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150), (c: AbstractControl) => this.correoDuplicado(c)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rol: ['USER' as Rol, [Validators.required]],
  });

  readonly filtrados = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    const rol = this.filtroRol();
    return this.usuarios()
      .filter((u) => (!rol || (u.rol ?? 'USER') === rol) && (!texto || `${u.nombre} ${u.correo}`.toLowerCase().includes(texto)))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });

  readonly pag = new Paginador(this.filtrados, 10);

  private readonly incidenciasPorUsuario = computed(() => {
    const mapa = new Map<number, { total: number; activas: number }>();
    for (const i of this.incidencias()) {
      const id = i.usuario?.id;
      if (id == null) continue;
      const v = mapa.get(id) ?? { total: 0, activas: 0 };
      v.total++;
      if (incidenciaActiva(i.estado)) v.activas++;
      mapa.set(id, v);
    }
    return mapa;
  });

  readonly avisoEliminar = computed(() => {
    const u = this.seleccionado();
    const n = u ? this.reportadas(u).total : 0;
    return n
      ? `Atención: reportó ${n} incidencia(s); se eliminarán en cascada junto con sus comentarios e historial.`
      : 'Esta acción no se puede deshacer.';
  });

  ngOnInit(): void {
    // El backend solo permite /api/usuarios a administradores.
    if (this.auth.esAdmin()) {
      this.cargar();
    } else {
      this.cargando.set(false);
    }
  }

  rol(valor?: Rol): RolMeta {
    return ROLES.find((r) => r.valor === (valor ?? 'USER')) ?? ROLES[0];
  }

  contarRol(rol: Rol): number {
    return this.usuarios().filter((u) => (u.rol ?? 'USER') === rol).length;
  }

  esYo(u: Usuario): boolean {
    const yo = this.auth.usuario();
    return !!yo && (yo.id === u.id || yo.correo?.toLowerCase() === u.correo?.toLowerCase());
  }

  reportadas(u: Usuario): { total: number; activas: number } {
    return this.incidenciasPorUsuario().get(u.id ?? -1) ?? { total: 0, activas: 0 };
  }

  comentariosDe(u: Usuario): number {
    return this.comentarios().filter((c) => c.autor?.id === u.id).length;
  }

  private correoDuplicado(control: AbstractControl): ValidationErrors | null {
    const valor = String(control.value ?? '').trim().toLowerCase();
    const existe =
      !!valor && this.usuarios?.().some((u) => u.correo?.toLowerCase() === valor && u.id !== this.editando?.()?.id);
    return existe ? { duplicado: true } : null;
  }

  invalido(campo: 'nombre' | 'correo' | 'password'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(): void {
    this.editando.set(null);
    this.formulario.reset({ nombre: '', correo: '', password: '', rol: 'USER' });
    this.formulario.controls.correo.enable();
    this.formulario.controls.password.enable();
    this.formulario.controls.rol.enable();
    this.modalAbierto.set(true);
  }

  abrirEditar(u: Usuario): void {
    this.editando.set(u);
    this.formulario.reset({ nombre: u.nombre, correo: u.correo, password: '', rol: (u.rol || 'USER') as Rol });
    // El correo identifica la cuenta de Supabase; la contraseña no se gestiona aquí.
    this.formulario.controls.correo.disable();
    this.formulario.controls.password.disable();
    // Evita que un administrador se quite a sí mismo los permisos.
    if (this.esYo(u)) {
      this.formulario.controls.rol.disable();
    } else {
      this.formulario.controls.rol.enable();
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
    const v = this.formulario.getRawValue();
    const payload: Usuario = { nombre: v.nombre.trim(), correo: v.correo.trim().toLowerCase(), rol: v.rol };
    const original = this.editando();
    this.guardando.set(true);
    const peticion = original
      ? this.usuarioService.actualizar(original.id!, { ...payload, id: original.id })
      : // Alta real: crea la credencial (Supabase vía /auth/register) y luego aplica el rol.
        // /auth/register no pasa por el errorInterceptor, por eso el aviso se muestra aquí.
        this.usuarioService.registrar({ nombre: payload.nombre, email: payload.correo, password: v.password }).pipe(
          catchError((err) => {
            this.toast.error(extraerMensajeError(err));
            return throwError(() => err);
          }),
          switchMap(() => this.usuarioService.listar()),
          switchMap((usuarios) => {
            const creado = usuarios.find((u) => u.correo?.toLowerCase() === payload.correo);
            if (!creado?.id) {
              return throwError(() => new Error('Cuenta creada, pero no se pudo asignar el rol. Edítala manualmente.'));
            }
            return payload.rol === (creado.rol ?? 'USER')
              ? of(creado)
              : this.usuarioService.actualizar(creado.id, { ...creado, rol: payload.rol });
          }),
        );

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success(original ? 'Usuario actualizado' : 'Cuenta creada');
        // Sin ficha en Técnicos (misma dirección de correo) no se le pueden asignar órdenes.
        if (payload.rol === 'TECNICO' && (original?.rol ?? 'USER') !== 'TECNICO') {
          this.toast.info('Registra su ficha en Técnicos con el mismo correo para poder asignarle órdenes.');
        }
        this.cerrarModal();
        this.cargar();
      },
      error: (err: unknown) => {
        this.guardando.set(false);
        // Los errores HTTP ya se notificaron; los locales no.
        if (!(err instanceof HttpErrorResponse)) {
          this.toast.error(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
        }
      },
    });
  }

  pedirEliminar(u: Usuario): void {
    if (this.esYo(u)) {
      return;
    }
    this.seleccionado.set(u);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const u = this.seleccionado();
    if (!u?.id) {
      return;
    }
    this.eliminando.set(true);
    this.usuarioService.eliminar(u.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
        this.seleccionado.set(null);
        this.toast.success('Usuario eliminado');
        this.cargar();
      },
      error: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
      },
    });
  }

  private cargar(): void {
    if (!this.usuarios().length) {
      this.cargando.set(true);
    }
    const vacio = catchError(() => of([]));
    forkJoin({
      usuarios: this.usuarioService.listar(),
      incidencias: this.incidenciaService.listar().pipe(vacio),
      comentarios: this.comentarioService.listar().pipe(vacio),
    }).subscribe({
      next: (d) => {
        this.usuarios.set(d.usuarios);
        this.incidencias.set(d.incidencias as Incidencia[]);
        this.comentarios.set(d.comentarios as ComentarioIncidencia[]);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }
}
