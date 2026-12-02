import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CategoriaInfraestructura } from '../../core/models/categoria-infraestructura.model';
import { Incidencia } from '../../core/models/incidencia.model';
import { Infraestructura } from '../../core/models/infraestructura.model';
import { AuthService } from '../../core/services/auth.service';
import { CategoriaInfraestructuraService } from '../../core/services/categoria-infraestructura.service';
import { IncidenciaService } from '../../core/services/incidencia.service';
import { InfraestructuraService } from '../../core/services/infraestructura.service';
import { ToastService } from '../../core/services/toast.service';
import { Tono, codigo, incidenciaActiva, tono } from '../../core/util/constantes';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ModalComponent, PIE_MODAL } from '../../shared/components/modal/modal.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

const TONOS: Tono[] = ['azul', 'cian', 'violeta', 'ambar', 'verde', 'rojo', 'gris'];

interface Resumen {
  categoria: CategoriaInfraestructura;
  activos: number;
  operativos: number;
  abiertas: number;
}

@Component({
  selector: 'app-categorias',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ModalComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    KpiCardComponent,
    IconComponent,
    SpinnerComponent,
  ],
  template: `
    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      <section class="mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <app-kpi-card etiqueta="Categorías" [valor]="categorias().length" icono="capas" tono="azul">
          <ng-container pie><span>{{ activas() }} activas · {{ categorias().length - activas() }} inactivas</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Activos clasificados" [valor]="infraestructuras().length" icono="server" tono="cian">
          <ng-container pie><span>Promedio {{ promedio() }} por categoría</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Más incidencias abiertas" [valor]="masIncidencias()?.abiertas ?? 0" icono="alerta" tono="rojo">
          <ng-container pie><span class="truncate">{{ masIncidencias()?.categoria?.nombre ?? 'Ninguna' }}</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Sin activos asignados" [valor]="vacias()" icono="vacio" tono="gris">
          <ng-container pie><span>Categorías sin uso</span></ng-container>
        </app-kpi-card>
      </section>

      <div class="card mb-4 flex flex-wrap items-center gap-2.5 p-3">
        <div class="tabs" role="tablist">
          @for (t of pestanas(); track t.valor) {
            <button type="button" role="tab" class="tab" [attr.aria-selected]="pestana() === t.valor" (click)="pestana.set(t.valor)">
              {{ t.etiqueta }} <span class="tab-count">{{ t.cantidad }}</span>
            </button>
          }
        </div>
        <label class="relative min-w-48 flex-1 sm:max-w-xs">
          <app-icon nombre="buscar" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input type="search" class="input pl-9" placeholder="Buscar categoría…" aria-label="Buscar categorías" [value]="filtro()" (input)="filtro.set($any($event.target).value)" />
        </label>
        @if (auth.esAdmin()) {
          <button type="button" class="btn btn-primary ml-auto" (click)="abrirCrear()">
            <app-icon nombre="mas" [tamano]="16" /> Nueva categoría
          </button>
        }
      </div>

      @if (filtradas().length) {
        <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          @for (r of filtradas(); track r.categoria.id) {
            <article class="card flex flex-col p-5 transition" [class.opacity-70]="!r.categoria.estadoActivo">
              <div class="flex items-start gap-3">
                <span class="grid size-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset" [class]="tono(tonoCat(r.categoria.id)).tile"><app-icon nombre="capas" [tamano]="20" /></span>
                <div class="min-w-0 flex-1">
                  <span class="code bg-slate-500/5 text-slate-600 ring-slate-300/50">{{ codigo('CAT', r.categoria.id) }}</span>
                  <h3 [title]="r.categoria.nombre" class="mt-1 line-clamp-2 text-[15px] leading-snug font-semibold text-slate-900">{{ r.categoria.nombre }}</h3>
                </div>
                <span class="badge badge-sm" [class]="r.categoria.estadoActivo ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-500 ring-slate-300/50'">
                  <span class="size-1.5 rounded-full" [class]="r.categoria.estadoActivo ? 'bg-emerald-500' : 'bg-slate-400'"></span>{{ r.categoria.estadoActivo ? 'Activa' : 'Inactiva' }}
                </span>
              </div>
              <p class="mt-3 mb-4 flex-1 text-[13px] leading-relaxed text-slate-500">{{ r.categoria.descripcion || 'Sin descripción.' }}</p>
              <div class="grid grid-cols-3 gap-2 border-t border-dashed border-slate-300/40 py-3">
                <div><strong class="block text-lg font-semibold text-slate-900 tabular-nums">{{ r.activos }}</strong><span class="text-[11.5px] text-slate-500">Activos</span></div>
                <div><strong class="block text-lg font-semibold text-slate-900 tabular-nums">{{ r.activos ? ((r.operativos / r.activos) * 100).toFixed(0) + '%' : '—' }}</strong><span class="text-[11.5px] text-slate-500">Operativos</span></div>
                <div><strong class="block text-lg font-bold tabular-nums" [class]="r.abiertas ? 'text-red-600' : 'text-slate-900'">{{ r.abiertas }}</strong><span class="text-[11.5px] text-slate-500">Incid. abiertas</span></div>
              </div>
              <div class="flex items-center gap-1 border-t border-slate-300/40 pt-3">
                <a class="btn btn-ghost btn-sm mr-auto" routerLink="/infraestructura" [queryParams]="{ categoria: r.categoria.id }">
                  Ver activos <app-icon nombre="flecha" [tamano]="13" />
                </a>
                @if (auth.esAdmin()) {
                  <button type="button" class="btn-icon" [title]="r.categoria.estadoActivo ? 'Desactivar' : 'Activar'" (click)="alternarEstado(r.categoria)">
                    <app-icon [nombre]="r.categoria.estadoActivo ? 'ocultar' : 'ver'" [tamano]="16" />
                  </button>
                  <button type="button" class="btn-icon" title="Editar" (click)="abrirEditar(r.categoria)"><app-icon nombre="editar" [tamano]="16" /></button>
                  <button type="button" class="btn-icon btn-icon-danger" title="Eliminar" (click)="pedirEliminar(r)"><app-icon nombre="eliminar" [tamano]="16" /></button>
                }
              </div>
            </article>
          }
        </section>
      } @else {
        <div class="card">
          <app-empty-state
            icono="capas"
            [titulo]="categorias().length ? 'Sin coincidencias' : 'No hay categorías registradas'"
            [mensaje]="categorias().length ? 'Prueba con otro término.' : 'Crea categorías como Servidores, Redes o Almacenamiento para clasificar el inventario.'"
          />
        </div>
      }
    }

    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar categoría' : 'Nueva categoría'"
      [codigo]="editando() ? codigo('CAT', editando()!.id) : ''"
      subtitulo="Agrupa activos de infraestructura con características comunes."
      icono="capas"
      tono="azul"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <label class="field-label" for="nombre">Nombre <span class="req">*</span>
          <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ formulario.controls.nombre.value.length }}/100</span>
        </label>
        <input id="nombre" class="input" formControlName="nombre" maxlength="100" placeholder="Ej. Servidores, Redes, Almacenamiento…" />
        @if (formulario.controls.nombre.hasError('duplicado')) {
          <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Ya existe una categoría con ese nombre.</p>
        } @else if (invalido('nombre')) {
          <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> El nombre es obligatorio.</p>
        }

        <label class="field-label mt-4" for="descripcion">Descripción
          <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ formulario.controls.descripcion.value.length }}/255</span>
        </label>
        <textarea id="descripcion" class="input" rows="3" formControlName="descripcion" maxlength="255" placeholder="Qué tipo de activos agrupa esta categoría…"></textarea>

        <label class="mt-4 flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-slate-500/5 p-3.5 ring-1 ring-slate-300/50">
          <span>
            <span class="block text-[13.5px] font-semibold text-slate-900">Categoría activa</span>
            <span class="text-xs text-slate-500">Las inactivas no aparecen al registrar activos nuevos.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            formControlName="estadoActivo"
            class="relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-slate-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform checked:bg-indigo-600 checked:after:translate-x-5"
          />
        </label>

        <footer [class]="pie">
          <small class="text-xs text-slate-500"><span class="req">*</span> Campos obligatorios</small>
          <div class="ml-auto flex gap-2">
            <button type="button" class="btn btn-secondary" (click)="cerrarModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="guardando()">
              @if (guardando()) {
                <span class="spinner"></span>
              }
              {{ editando() ? 'Guardar cambios' : 'Crear categoría' }}
            </button>
          </div>
        </footer>
      </form>
    </app-modal>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      [procesando]="eliminando()"
      titulo="Eliminar categoría"
      [mensaje]="'¿Eliminar la categoría ' + (seleccionada()?.categoria?.nombre || '') + '?'"
      detalle="La categoría no tiene activos asignados. Esta acción no se puede deshacer."
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class CategoriasComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly categoriaService = inject(CategoriaInfraestructuraService);
  private readonly infraestructuraService = inject(InfraestructuraService);
  private readonly incidenciaService = inject(IncidenciaService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly codigo = codigo;
  readonly tono = tono;
  readonly pie = PIE_MODAL;

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly eliminando = signal(false);
  readonly categorias = signal<CategoriaInfraestructura[]>([]);
  readonly infraestructuras = signal<Infraestructura[]>([]);
  readonly incidencias = signal<Incidencia[]>([]);
  readonly filtro = signal('');
  readonly pestana = signal<'todas' | 'activas' | 'inactivas'>('todas');
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<CategoriaInfraestructura | null>(null);
  readonly seleccionada = signal<Resumen | null>(null);

  readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100), (c: AbstractControl) => this.nombreDuplicado(c)]],
    descripcion: ['', [Validators.maxLength(255)]],
    estadoActivo: [true],
  });

  readonly resumenes = computed<Resumen[]>(() =>
    this.categorias().map((categoria) => {
      const activos = this.infraestructuras().filter((i) => i.categoria?.id === categoria.id);
      const ids = new Set(activos.map((a) => a.id));
      return {
        categoria,
        activos: activos.length,
        operativos: activos.filter((a) => (a.estado || '').toUpperCase() === 'ACTIVO').length,
        abiertas: this.incidencias().filter((i) => ids.has(i.infraestructura?.id) && incidenciaActiva(i.estado)).length,
      };
    }),
  );

  readonly activas = computed(() => this.categorias().filter((c) => c.estadoActivo).length);
  readonly vacias = computed(() => this.resumenes().filter((r) => r.activos === 0).length);
  readonly promedio = computed(() => {
    const n = this.categorias().length;
    return n ? (this.infraestructuras().length / n).toFixed(1) : '0';
  });
  readonly masIncidencias = computed(
    () => [...this.resumenes()].sort((a, b) => b.abiertas - a.abiertas).find((r) => r.abiertas > 0) ?? null,
  );

  readonly pestanas = computed(() => [
    { valor: 'todas' as const, etiqueta: 'Todas', cantidad: this.categorias().length },
    { valor: 'activas' as const, etiqueta: 'Activas', cantidad: this.activas() },
    { valor: 'inactivas' as const, etiqueta: 'Inactivas', cantidad: this.categorias().length - this.activas() },
  ]);

  readonly filtradas = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    const pestana = this.pestana();
    return this.resumenes()
      .filter((r) => {
        if (pestana === 'activas' && !r.categoria.estadoActivo) return false;
        if (pestana === 'inactivas' && r.categoria.estadoActivo) return false;
        return !texto || `${r.categoria.nombre} ${r.categoria.descripcion ?? ''}`.toLowerCase().includes(texto);
      })
      .sort((a, b) => a.categoria.nombre.localeCompare(b.categoria.nombre, 'es'));
  });

  ngOnInit(): void {
    this.cargar();
  }

  tonoCat(id?: number): Tono {
    return id == null ? 'gris' : TONOS[id % TONOS.length];
  }

  /** nombre es UNIQUE en la BD. */
  private nombreDuplicado(control: AbstractControl): ValidationErrors | null {
    const valor = String(control.value ?? '').trim().toLowerCase();
    const existe =
      !!valor &&
      this.categorias?.().some((c) => c.nombre.trim().toLowerCase() === valor && c.id !== this.editando?.()?.id);
    return existe ? { duplicado: true } : null;
  }

  invalido(campo: 'nombre'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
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
    const v = this.formulario.getRawValue();
    const payload: CategoriaInfraestructura = {
      nombre: v.nombre.trim(),
      descripcion: v.descripcion.trim() || null,
      estadoActivo: v.estadoActivo,
    };
    const original = this.editando();
    this.guardando.set(true);
    const peticion = original
      ? this.categoriaService.actualizar(original.id!, { ...payload, id: original.id })
      : this.categoriaService.crear(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success(original ? 'Categoría actualizada' : 'Categoría creada');
        this.cerrarModal();
        this.cargar();
      },
      error: () => {
        this.guardando.set(false);
      },
    });
  }

  alternarEstado(categoria: CategoriaInfraestructura): void {
    const nuevo = !categoria.estadoActivo;
    this.categoriaService.actualizar(categoria.id!, { ...categoria, estadoActivo: nuevo }).subscribe({
      next: () => {
        this.categorias.update((lista) => lista.map((c) => (c.id === categoria.id ? { ...c, estadoActivo: nuevo } : c)));
        this.toast.success(`Categoría ${nuevo ? 'activada' : 'desactivada'}`);
      },
    });
  }

  pedirEliminar(r: Resumen): void {
    if (r.activos > 0) {
      this.toast.warning(
        `No se puede eliminar "${r.categoria.nombre}": tiene ${r.activos} activo(s). Desactívala en su lugar.`,
      );
      return;
    }
    this.seleccionada.set(r);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const id = this.seleccionada()?.categoria.id;
    if (!id) {
      return;
    }
    this.eliminando.set(true);
    this.categoriaService.eliminar(id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
        this.seleccionada.set(null);
        this.toast.success('Categoría eliminada');
        this.cargar();
      },
      error: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
      },
    });
  }

  private cargar(): void {
    if (!this.categorias().length) {
      this.cargando.set(true);
    }
    const vacio = catchError(() => of([]));
    forkJoin({
      categorias: this.categoriaService.listar(),
      infraestructuras: this.infraestructuraService.listar().pipe(vacio),
      incidencias: this.incidenciaService.listar().pipe(vacio),
    }).subscribe({
      next: (d) => {
        this.categorias.set(d.categorias);
        this.infraestructuras.set(d.infraestructuras as Infraestructura[]);
        this.incidencias.set(d.incidencias as Incidencia[]);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }
}
