import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Mantenimiento } from '../../core/models/mantenimiento.model';
import { Tecnico } from '../../core/models/tecnico.model';
import { AuthService } from '../../core/services/auth.service';
import { MantenimientoService } from '../../core/services/mantenimiento.service';
import { TecnicoService } from '../../core/services/tecnico.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { Usuario } from '../../core/models/usuario.model';
import { ToastService } from '../../core/services/toast.service';
import { Tono, codigo, iniciales, mantenimientoActivo, tono, tonoAvatar } from '../../core/util/constantes';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { DrawerComponent, TITULO_SECCION } from '../../shared/components/drawer/drawer.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { EstadoBadgeComponent } from '../../shared/components/estado-badge/estado-badge.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ModalComponent, PIE_MODAL } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { Paginador, PaginadorComponent } from '../../shared/components/paginador/paginador.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

/** Carga a partir de la cual se considera a un técnico saturado. */
const CARGA_MAXIMA = 4;

@Component({
  selector: 'app-tecnicos',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    PageHeaderComponent,
    ModalComponent,
    ConfirmDialogComponent,
    DrawerComponent,
    EstadoBadgeComponent,
    EmptyStateComponent,
    KpiCardComponent,
    IconComponent,
    PaginadorComponent,
    SpinnerComponent,
  ],
  template: `
    <app-page-header
      seccion="Personas"
      titulo="Gestión de Técnicos"
      subtitulo="Equipo especializado que atiende las órdenes de mantenimiento, con su carga de trabajo actual."
    >
      @if (auth.esAdmin()) {
        <button type="button" class="btn btn-primary" (click)="abrirCrear()">
          <app-icon nombre="mas" [tamano]="16" /> Nuevo técnico
        </button>
      }
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      @if (sinFicha().length) {
        <section class="mb-5 flex flex-wrap items-start gap-3 rounded-2xl bg-amber-50 p-4 text-[13px] text-slate-700 ring-1 ring-amber-200">
          <app-icon nombre="alerta" [tamano]="17" class="mt-0.5 text-amber-600" />
          <div class="min-w-0 flex-1">
            <p class="font-semibold text-slate-900">
              {{ sinFicha().length === 1 ? 'Hay 1 usuario con rol Técnico sin ficha' : 'Hay ' + sinFicha().length + ' usuarios con rol Técnico sin ficha' }}
            </p>
            <p class="mt-0.5 text-slate-600">No se les puede asignar órdenes hasta registrar su ficha (se vinculan por el correo).</p>
            <div class="mt-2.5 flex flex-wrap gap-2">
              @for (u of sinFicha(); track u.id) {
                <button type="button" class="btn btn-secondary btn-sm" (click)="crearFichaDe(u)">
                  <app-icon nombre="mas" [tamano]="13" /> {{ u.nombre }} · {{ u.correo }}
                </button>
              }
            </div>
          </div>
        </section>
      }
      <section class="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <app-kpi-card etiqueta="Técnicos registrados" [valor]="tecnicos().length" icono="tecnico" tono="azul">
          <ng-container pie><span>En el directorio del equipo</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Disponibles" [valor]="disponibles()" icono="check" tono="verde">
          <ng-container pie><span>Sin órdenes activas</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Órdenes activas" [valor]="ordenesActivas()" icono="llave" tono="violeta">
          <ng-container pie>
            <span>Promedio por técnico</span>
            <span class="badge badge-sm bg-violet-50 text-violet-700 ring-violet-200">{{ promedioCarga() }}</span>
          </ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Especialidades" [valor]="especialidades().length" icono="capas" tono="cian">
          <ng-container pie><span class="truncate">{{ especialidades().slice(0, 3).join(' · ') || '—' }}</span></ng-container>
        </app-kpi-card>
      </section>

      <section class="card overflow-hidden">
        <div class="flex flex-wrap items-center gap-2.5 border-b border-slate-300/40 p-4">
          <label class="relative min-w-52 flex-1 sm:max-w-sm">
            <app-icon nombre="buscar" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              class="input pl-9"
              placeholder="Buscar por nombre, especialidad, correo o teléfono…"
              aria-label="Buscar técnicos"
              [value]="filtro()"
              (input)="filtro.set($any($event.target).value); pag.reiniciar()"
            />
          </label>
          <select class="input w-auto min-w-44 flex-1 sm:flex-none" aria-label="Especialidad" [value]="filtroEspecialidad()" (change)="filtroEspecialidad.set($any($event.target).value); pag.reiniciar()">
            <option value="">Especialidad: todas</option>
            @for (e of especialidades(); track e) {
              <option [value]="e" [selected]="filtroEspecialidad() === e">{{ e }}</option>
            }
          </select>
          <select class="input w-auto min-w-44 flex-1 sm:flex-none" aria-label="Disponibilidad" [value]="filtroCarga()" (change)="filtroCarga.set($any($event.target).value); pag.reiniciar()">
            <option value="">Disponibilidad: todas</option>
            <option value="libre">Disponibles</option>
            <option value="ocupado">Con órdenes activas</option>
          </select>
          @if (hayFiltros()) {
            <button type="button" class="btn btn-ghost btn-sm" (click)="limpiarFiltros()">
              <app-icon nombre="cerrar" [tamano]="14" /> Limpiar
            </button>
          }
        </div>

        @if (filtrados().length) {
          <div class="relative overflow-x-auto">
            <table class="w-full border-separate border-spacing-0 text-[13.5px]">
              <thead>
                <tr>
                  <th class="th">ID</th>
                  <th class="th">Técnico</th>
                  <th class="th">Contacto</th>
                  <th class="th min-w-44">Carga actual</th>
                  <th class="th text-right">Intervenciones</th>
                  <th class="th text-right">Acciones</th>
                </tr>
              </thead>
              <tbody class="[&>tr:last-child>td]:border-b-0">
                @for (t of pag.items(); track t.id) {
                  <tr class="cursor-pointer" (click)="detalleId.set(t.id ?? null)">
                    <td class="td"><span class="code">{{ codigo('TEC', t.id) }}</span></td>
                    <td class="td">
                      <span class="flex items-center gap-3">
                        <span class="grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ring-1 ring-inset" [class]="tono(tonoAvatar(t.nombre + t.apellido)).tile">{{ iniciales(t.nombre + ' ' + t.apellido) }}</span>
                        <span class="min-w-0">
                          <span class="block font-semibold whitespace-nowrap text-slate-900">{{ t.nombre }} {{ t.apellido }}</span>
                          <span class="badge badge-sm mt-0.5 bg-indigo-50 text-indigo-700 ring-indigo-200">{{ t.especialidad }}</span>
                        </span>
                      </span>
                    </td>
                    <td class="td" (click)="$event.stopPropagation()">
                      <a class="flex items-center gap-1.5 hover:text-indigo-600" [href]="'mailto:' + t.correo"><app-icon nombre="correo" [tamano]="13" class="text-slate-400" />{{ t.correo }}</a>
                      <a class="mt-1 flex items-center gap-1.5 tabular-nums hover:text-indigo-600" [href]="'tel:' + t.telefono"><app-icon nombre="telefono" [tamano]="13" class="text-slate-400" />{{ formatoTelefono(t.telefono) }}</a>
                    </td>
                    <td class="td">
                      @let c = carga(t);
                      <span class="mb-1.5 block text-xs font-semibold" [class]="c ? 'text-slate-700' : 'text-emerald-600'">
                        {{ c ? c + (c === 1 ? ' orden activa' : ' órdenes activas') : 'Disponible' }}
                      </span>
                      <div class="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div class="h-full rounded-full transition-all" [class]="tono(tonoCarga(c)).dot" [style.width.%]="(c / cargaMaxima) * 100"></div>
                      </div>
                    </td>
                    <td class="td text-right">
                      <span class="block font-semibold text-slate-900 tabular-nums">{{ mantenimientosDe(t).length }}</span>
                      <span class="block text-[12.5px] text-slate-500">{{ completados(t) }} completadas</span>
                    </td>
                    <td class="td text-right whitespace-nowrap" (click)="$event.stopPropagation()">
                      <div class="inline-flex gap-0.5">
                        <button type="button" class="btn-icon" title="Ver detalle" (click)="detalleId.set(t.id ?? null)"><app-icon nombre="ver" [tamano]="16" /></button>
                        @if (auth.esAdmin()) {
                          <button type="button" class="btn-icon" [attr.aria-label]="'Editar a ' + t.nombre" title="Editar" (click)="abrirEditar(t)"><app-icon nombre="editar" [tamano]="16" /></button>
                          <button type="button" class="btn-icon btn-icon-danger" [attr.aria-label]="'Eliminar a ' + t.nombre" title="Eliminar" (click)="pedirEliminar(t)"><app-icon nombre="eliminar" [tamano]="16" /></button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-paginador [paginador]="pag" entidad="técnicos" />
        } @else {
          <app-empty-state
            icono="tecnico"
            [titulo]="tecnicos().length ? 'No encontramos técnicos' : 'Aún no hay técnicos'"
            [mensaje]="tecnicos().length ? 'Prueba con otro nombre o cambia los filtros aplicados.' : 'Registra al equipo técnico para poder asignar mantenimientos.'"
          >
            @if (hayFiltros()) {
              <button type="button" class="btn btn-secondary btn-sm mt-2" (click)="limpiarFiltros()">Limpiar búsqueda</button>
            }
          </app-empty-state>
        }
      </section>
    }

    <!-- ============ Formulario ============ -->
    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar personal técnico' : 'Registrar personal técnico'"
      [codigo]="editando() ? codigo('TEC', editando()!.id) : ''"
      subtitulo="Datos de contacto y área de conocimiento del especialista."
      icono="tecnico"
      tono="azul"
      tamano="lg"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="divide-y divide-slate-200 [&>section]:py-5 [&>section:first-child]:pt-0">
          <section>
            <h3 class="section-title"><app-icon nombre="usuario" [tamano]="15" class="text-indigo-600" /> Datos personales</h3>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="field-label" for="nombre">Nombre <span class="req">*</span></label>
                <input id="nombre" class="input" formControlName="nombre" maxlength="100" autocomplete="given-name" placeholder="Ej. Roberto" />
                @if (invalido('nombre')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> El nombre es obligatorio.</p>
                }
              </div>
              <div>
                <label class="field-label" for="apellido">Apellido <span class="req">*</span></label>
                <input id="apellido" class="input" formControlName="apellido" maxlength="100" autocomplete="family-name" placeholder="Ej. Téllez" />
                @if (invalido('apellido')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> El apellido es obligatorio.</p>
                }
              </div>
              <div class="sm:col-span-2">
                <label class="field-label" for="especialidad">Especialidad técnica <span class="req">*</span></label>
                <div class="relative">
                  <app-icon nombre="capas" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                  <input id="especialidad" class="input pl-9" formControlName="especialidad" maxlength="100" list="especialidades-existentes" placeholder="Ej. Redes, bases de datos, electricidad…" />
                </div>
                <datalist id="especialidades-existentes">
                  @for (e of especialidades(); track e) {
                    <option [value]="e"></option>
                  }
                </datalist>
                @if (invalido('especialidad')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> La especialidad es obligatoria.</p>
                } @else {
                  <p class="hint-text">Reutiliza una especialidad existente para mantener los filtros consistentes.</p>
                }
              </div>
            </div>
          </section>

          <section>
            <h3 class="section-title"><app-icon nombre="telefono" [tamano]="15" class="text-indigo-600" /> Contacto</h3>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="field-label" for="correo">Correo electrónico <span class="req">*</span></label>
                <div class="relative">
                  <app-icon nombre="correo" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                  <input id="correo" type="email" class="input pl-9" formControlName="correo" maxlength="150" autocomplete="email" placeholder="nombre@empresa.com" />
                </div>
                @if (formulario.controls.correo.hasError('duplicado')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Ya existe un técnico con este correo.</p>
                } @else if (invalido('correo')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Ingresa un correo válido.</p>
                }
              </div>
              <div>
                <label class="field-label" for="telefono">Teléfono <span class="req">*</span>
                  <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ formulario.controls.telefono.value.length }}/9</span>
                </label>
                <div class="relative">
                  <app-icon nombre="telefono" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                  <input id="telefono" type="tel" inputmode="numeric" class="input pl-9 tabular-nums" formControlName="telefono" maxlength="9" autocomplete="tel" placeholder="999999999" (input)="soloDigitos($event)" />
                </div>
                @if (invalido('telefono')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Debe tener exactamente 9 dígitos.</p>
                }
              </div>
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
              {{ editando() ? 'Guardar cambios' : 'Registrar técnico' }}
            </button>
          </div>
        </footer>
      </form>
    </app-modal>

    <!-- ============ Detalle ============ -->
    <app-drawer
      [abierto]="!!detalle()"
      [titulo]="(detalle()?.nombre ?? '') + ' ' + (detalle()?.apellido ?? '')"
      [subtitulo]="detalle()?.especialidad ?? ''"
      [codigo]="codigo('TEC', detalle()?.id)"
      icono="tecnico"
      tono="azul"
      (cerrar)="detalleId.set(null)"
    >
      @if (detalle(); as t) {
        <dl class="grid grid-cols-2 gap-x-5 gap-y-4">
          <div><dt class="eyebrow mb-1 text-slate-400">Correo</dt><dd><a class="font-medium break-all text-indigo-600 hover:underline" [href]="'mailto:' + t.correo">{{ t.correo }}</a></dd></div>
          <div><dt class="eyebrow mb-1 text-slate-400">Teléfono</dt><dd><a class="font-medium text-indigo-600 tabular-nums hover:underline" [href]="'tel:' + t.telefono">{{ formatoTelefono(t.telefono) }}</a></dd></div>
          <div><dt class="eyebrow mb-1 text-slate-400">Órdenes activas</dt><dd class="text-lg font-semibold text-slate-900 tabular-nums">{{ carga(t) }}</dd></div>
          <div><dt class="eyebrow mb-1 text-slate-400">Completadas</dt><dd class="text-lg font-semibold text-slate-900 tabular-nums">{{ completados(t) }}</dd></div>
        </dl>

        <h3 [class]="tsec">
          <app-icon nombre="llave" [tamano]="16" class="text-slate-400" /> Mantenimientos asignados
          <span class="badge badge-sm ml-auto bg-slate-100 text-slate-600 ring-slate-300/50">{{ mantenimientosDe(t).length }}</span>
        </h3>
        <div class="space-y-2">
          @for (m of mantenimientosDe(t); track m.id) {
            <a class="flex items-center gap-3 rounded-xl p-3 ring-1 ring-slate-300/50 transition hover:bg-slate-500/5 hover:ring-slate-300" [routerLink]="['/mantenimientos']" [queryParams]="{ ver: m.id }">
              <span class="code">{{ codigo('MNT', m.id) }}</span>
              <span class="min-w-0 flex-1">
                <span class="block truncate font-semibold text-slate-900">{{ m.descripcion }}</span>
                <span class="block text-xs text-slate-500">{{ m.fechaInicio | date: 'dd/MM/yyyy HH:mm' }} · {{ codigo('INC', m.incidencia.id) }}</span>
              </span>
              <app-estado-badge [estado]="m.estado" [pequeno]="true" />
            </a>
          } @empty {
            <p class="text-[13px] text-slate-500">Este técnico aún no tiene mantenimientos asignados.</p>
          }
        </div>
      }
      <ng-container pie>
        @if (detalle(); as t) {
          <button type="button" class="btn btn-secondary" (click)="detalleId.set(null)">Cerrar</button>
          @if (auth.esAdmin()) {
            <button type="button" class="btn btn-primary" (click)="abrirEditar(t)">
              <app-icon nombre="editar" [tamano]="15" /> Editar
            </button>
          }
        }
      </ng-container>
    </app-drawer>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      [procesando]="eliminando()"
      titulo="Eliminar técnico"
      [mensaje]="'¿Eliminar a ' + (seleccionado()?.nombre || '') + ' ' + (seleccionado()?.apellido || '') + '?'"
      [detalle]="avisoEliminar()"
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class TecnicosComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly tecnicoService = inject(TecnicoService);
  private readonly mantenimientoService = inject(MantenimientoService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly codigo = codigo;
  readonly tono = tono;
  readonly pie = PIE_MODAL;
  readonly tsec = TITULO_SECCION;
  readonly iniciales = iniciales;
  readonly tonoAvatar = tonoAvatar;
  readonly cargaMaxima = CARGA_MAXIMA;

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly eliminando = signal(false);
  readonly tecnicos = signal<Tecnico[]>([]);
  readonly mantenimientos = signal<Mantenimiento[]>([]);
  readonly usuarios = signal<Usuario[]>([]);
  readonly filtro = signal('');
  readonly filtroEspecialidad = signal('');
  readonly filtroCarga = signal('');
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<Tecnico | null>(null);
  readonly seleccionado = signal<Tecnico | null>(null);
  readonly detalleId = signal<number | null>(null);

  readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellido: ['', [Validators.required, Validators.maxLength(100)]],
    especialidad: ['', [Validators.required, Validators.maxLength(100)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150), (c: AbstractControl) => this.correoDuplicado(c)]],
    telefono: ['', [Validators.required, Validators.pattern(/^\d{9}$/)]],
  });

  /** Cuentas con rol TECNICO que aún no tienen ficha (la ficha se vincula por correo). */
  readonly sinFicha = computed(() => {
    const correos = new Set(this.tecnicos().map((t) => t.correo?.toLowerCase()));
    return this.usuarios().filter((u) => u.rol === 'TECNICO' && !correos.has(u.correo?.toLowerCase()));
  });

  readonly detalle = computed(() => this.tecnicos().find((t) => t.id === this.detalleId()) ?? null);

  private readonly porTecnico = computed(() => {
    const mapa = new Map<number, Mantenimiento[]>();
    for (const m of this.mantenimientos()) {
      const id = m.tecnico?.id;
      if (id != null) {
        mapa.set(id, [...(mapa.get(id) ?? []), m]);
      }
    }
    return mapa;
  });

  readonly especialidades = computed(() => {
    const unicas = new Map<string, string>();
    for (const t of this.tecnicos()) {
      const e = t.especialidad?.trim();
      if (e) {
        unicas.set(e.toLocaleLowerCase(), e);
      }
    }
    return [...unicas.values()].sort((a, b) => a.localeCompare(b, 'es'));
  });

  readonly disponibles = computed(() => this.tecnicos().filter((t) => this.carga(t) === 0).length);
  readonly ordenesActivas = computed(() => this.mantenimientos().filter((m) => mantenimientoActivo(m.estado)).length);
  readonly promedioCarga = computed(() => {
    const n = this.tecnicos().length;
    return n ? (this.ordenesActivas() / n).toFixed(1) : '0';
  });

  readonly hayFiltros = computed(() => !!this.filtro().trim() || !!this.filtroEspecialidad() || !!this.filtroCarga());

  readonly filtrados = computed(() => {
    const texto = this.filtro().trim().toLocaleLowerCase();
    const especialidad = this.filtroEspecialidad().toLocaleLowerCase();
    const carga = this.filtroCarga();
    return this.tecnicos()
      .filter((t) => {
        if (especialidad && t.especialidad?.trim().toLocaleLowerCase() !== especialidad) return false;
        if (carga === 'libre' && this.carga(t) > 0) return false;
        if (carga === 'ocupado' && this.carga(t) === 0) return false;
        if (!texto) return true;
        return [codigo('TEC', t.id), t.nombre, t.apellido, t.especialidad, t.correo, t.telefono]
          .join(' ')
          .toLocaleLowerCase()
          .includes(texto);
      })
      .sort((a, b) => `${a.nombre} ${a.apellido}`.localeCompare(`${b.nombre} ${b.apellido}`, 'es'));
  });

  readonly pag = new Paginador(this.filtrados, 10);

  readonly avisoEliminar = computed(() => {
    const t = this.seleccionado();
    const n = t ? this.mantenimientosDe(t).length : 0;
    return n
      ? `Atención: su historial de ${n} mantenimiento(s) finalizado(s) también se eliminará, junto con sus materiales.`
      : 'Esta acción no se puede deshacer.';
  });

  ngOnInit(): void {
    this.cargar();
  }

  mantenimientosDe(t: Tecnico): Mantenimiento[] {
    return [...(this.porTecnico().get(t.id ?? -1) ?? [])].sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  }

  carga(t: Tecnico): number {
    return (this.porTecnico().get(t.id ?? -1) ?? []).filter((m) => mantenimientoActivo(m.estado)).length;
  }

  completados(t: Tecnico): number {
    return (this.porTecnico().get(t.id ?? -1) ?? []).filter((m) => (m.estado || '').toUpperCase() === 'COMPLETADO').length;
  }

  tonoCarga(c: number): Tono {
    return c === 0 ? 'verde' : c < CARGA_MAXIMA - 1 ? 'azul' : c < CARGA_MAXIMA ? 'ambar' : 'rojo';
  }

  formatoTelefono(tel: string): string {
    return /^\d{9}$/.test(tel) ? `${tel.slice(0, 3)} ${tel.slice(3, 6)} ${tel.slice(6)}` : tel;
  }

  soloDigitos(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = input.value.replace(/\D/g, '').slice(0, 9);
    if (limpio !== input.value) {
      this.formulario.controls.telefono.setValue(limpio);
    }
  }

  /** correo es UNIQUE en la BD: avisamos antes de enviar. */
  private correoDuplicado(control: AbstractControl): ValidationErrors | null {
    const valor = String(control.value ?? '').trim().toLowerCase();
    if (!valor) {
      return null;
    }
    const existe = this.tecnicos?.().some(
      (t) => t.correo?.toLowerCase() === valor && t.id !== this.editando?.()?.id,
    );
    return existe ? { duplicado: true } : null;
  }

  limpiarFiltros(): void {
    this.filtro.set('');
    this.filtroEspecialidad.set('');
    this.filtroCarga.set('');
    this.pag.reiniciar();
  }

  invalido(campo: 'nombre' | 'apellido' | 'especialidad' | 'correo' | 'telefono'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(): void {
    this.editando.set(null);
    this.formulario.reset({ nombre: '', apellido: '', especialidad: '', correo: '', telefono: '' });
    this.modalAbierto.set(true);
  }

  /** Abre el alta con los datos de la cuenta; faltan especialidad y teléfono. */
  crearFichaDe(u: Usuario): void {
    const [nombre, ...resto] = (u.nombre || '').trim().split(/\s+/);
    this.abrirCrear();
    this.formulario.patchValue({ nombre: nombre ?? '', apellido: resto.join(' '), correo: u.correo });
  }

  abrirEditar(t: Tecnico): void {
    this.editando.set(t);
    this.formulario.reset({
      nombre: t.nombre,
      apellido: t.apellido,
      especialidad: t.especialidad,
      correo: t.correo,
      telefono: t.telefono,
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
    const v = this.formulario.getRawValue();
    const payload: Tecnico = {
      nombre: v.nombre.trim(),
      apellido: v.apellido.trim(),
      especialidad: v.especialidad.trim(),
      correo: v.correo.trim().toLowerCase(),
      telefono: v.telefono,
    };
    const original = this.editando();
    this.guardando.set(true);
    const peticion = original
      ? this.tecnicoService.actualizar(original.id!, { ...payload, id: original.id })
      : this.tecnicoService.crear(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success(original ? 'Técnico actualizado' : 'Técnico registrado');
        this.cerrarModal();
        this.cargar();
      },
      error: () => {
        this.guardando.set(false);
      },
    });
  }

  pedirEliminar(t: Tecnico): void {
    const activas = this.carga(t);
    if (activas > 0) {
      this.toast.warning(
        `${t.nombre} ${t.apellido} tiene ${activas} orden(es) activa(s). Reasígnalas o ciérralas antes de eliminarlo.`,
      );
      return;
    }
    this.seleccionado.set(t);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const t = this.seleccionado();
    if (!t?.id) {
      return;
    }
    this.eliminando.set(true);
    this.tecnicoService.eliminar(t.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
        this.seleccionado.set(null);
        if (this.detalleId() === t.id) {
          this.detalleId.set(null);
        }
        this.toast.success('Técnico eliminado');
        this.cargar();
      },
      error: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
      },
    });
  }

  private cargar(): void {
    if (!this.tecnicos().length) {
      this.cargando.set(true);
    }
    forkJoin({
      tecnicos: this.tecnicoService.listar(),
      mantenimientos: this.mantenimientoService.listar().pipe(catchError(() => of([] as Mantenimiento[]))),
      usuarios: this.usuarioService.listar().pipe(catchError(() => of([] as Usuario[]))),
    }).subscribe({
      next: (d) => {
        this.tecnicos.set(d.tecnicos);
        this.mantenimientos.set(d.mantenimientos);
        this.usuarios.set(d.usuarios);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }
}
