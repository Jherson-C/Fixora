import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CategoriaInfraestructura } from '../../core/models/categoria-infraestructura.model';
import { Incidencia } from '../../core/models/incidencia.model';
import { Infraestructura } from '../../core/models/infraestructura.model';
import { AuthService } from '../../core/services/auth.service';
import { CategoriaInfraestructuraService } from '../../core/services/categoria-infraestructura.service';
import { ContadoresService } from '../../core/services/contadores.service';
import { IncidenciaService } from '../../core/services/incidencia.service';
import { InfraestructuraService } from '../../core/services/infraestructura.service';
import { ToastService } from '../../core/services/toast.service';
import {
  COLOR_TONO,
  ESTADOS_INFRAESTRUCTURA,
  Tono,
  codigo,
  incidenciaActiva,
  metaEstado,
  tono,
} from '../../core/util/constantes';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { DrawerComponent, TITULO_SECCION } from '../../shared/components/drawer/drawer.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { EstadoBadgeComponent } from '../../shared/components/estado-badge/estado-badge.component';
import { DonaComponent } from '../../shared/components/graficos/dona.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { MedidorComponent } from '../../shared/components/graficos/medidor.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ModalComponent, PIE_MODAL } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { Paginador, PaginadorComponent } from '../../shared/components/paginador/paginador.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

const TONOS_CATEGORIA: Tono[] = ['azul', 'cian', 'violeta', 'ambar', 'verde', 'rojo', 'gris'];

@Component({
  selector: 'app-infraestructura',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    ModalComponent,
    ConfirmDialogComponent,
    DrawerComponent,
    EstadoBadgeComponent,
    EmptyStateComponent,
    KpiCardComponent,
    MedidorComponent,
    IconComponent,
    PaginadorComponent,
    SpinnerComponent,
    DonaComponent,
  ],
  template: `
    <app-page-header
      seccion="Operaciones"
      titulo="Inventario de Activos Tecnológicos"
      subtitulo="Infraestructura registrada, su categoría, ubicación física y estado operativo."
    >
      <a routerLink="/configuracion" [queryParams]="{ tab: 'categorias' }" class="btn btn-secondary">
        <app-icon nombre="capas" [tamano]="16" /> Categorías
      </a>
      <button
        type="button"
        class="btn btn-primary"
        [class.opacity-60]="!auth.esAdmin()"
        [title]="auth.esAdmin() ? 'Registrar un nuevo activo en el inventario' : 'Solo los administradores pueden registrar activos'"
        (click)="abrirCrear()"
      >
        <app-icon [nombre]="auth.esAdmin() ? 'mas' : 'candado'" [tamano]="16" />
        Registrar activo tecnológico
      </button>
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      <section class="escalonar mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <app-kpi-card etiqueta="Total de activos" [valor]="infraestructuras().length" unidad="registrados" icono="server" tono="azul">
          <ng-container pie>
            <span>{{ categorias().length }} categorías</span>
            <span>{{ ubicaciones().length }} ubicaciones</span>
          </ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Operativos / en línea" [valor]="contar('ACTIVO')" icono="check" tono="verde">
          <div grafico class="flex h-full items-center justify-end">
            <app-medidor [valor]="+porcentaje('ACTIVO')" etiqueta="Disponibilidad" leyenda="disponibles" color="var(--color-emerald-500)" [tamano]="46" />
          </div>
          <ng-container pie><span>Disponibilidad del inventario</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="En mantenimiento" [valor]="contar('MANTENIMIENTO')" icono="llave" tono="ambar">
          <div grafico class="flex h-full items-center justify-end">
            <app-medidor [valor]="+porcentaje('MANTENIMIENTO')" etiqueta="Parte del inventario en mantenimiento" leyenda="del inventario" color="var(--color-amber-500)" [tamano]="46" />
          </div>
          <ng-container pie><span>Fuera de uso temporalmente</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Críticos / fuera de servicio" [valor]="contar('CRITICO') + contar('INACTIVO')" icono="triangulo" tono="rojo">
          <ng-container pie>
            <span>{{ activosConIncidencias() }} con incidencias abiertas</span>
            @if (contar('CRITICO')) {
              <button type="button" class="font-semibold text-red-600 hover:underline" (click)="filtroEstado.set('CRITICO'); pag.reiniciar()">Filtrar</button>
            }
          </ng-container>
        </app-kpi-card>
      </section>

      <section class="card overflow-hidden">
        <div class="flex flex-wrap items-center gap-2.5 border-b border-slate-300/40 p-4">
          <label class="relative min-w-52 flex-1 lg:max-w-sm">
            <app-icon nombre="buscar" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              class="input pl-9"
              placeholder="Buscar por código, nombre, ubicación o descripción…"
              aria-label="Buscar activos"
              [value]="filtro()"
              (input)="filtro.set($any($event.target).value); pag.reiniciar()"
            />
          </label>
          <select class="input w-auto min-w-40 flex-1 sm:flex-none" aria-label="Categoría" [value]="filtroCategoria()" (change)="filtroCategoria.set($any($event.target).value); pag.reiniciar()">
            <option value="">Categoría: todas</option>
            @for (c of categorias(); track c.id) {
              <option [value]="c.id" [selected]="filtroCategoria() === '' + c.id">{{ c.nombre }}</option>
            }
          </select>
          <select class="input w-auto min-w-40 flex-1 sm:flex-none" aria-label="Estado" [value]="filtroEstado()" (change)="filtroEstado.set($any($event.target).value); pag.reiniciar()">
            <option value="">Estado: todos</option>
            @for (e of estados; track e.valor) {
              <option [value]="e.valor">{{ e.etiqueta }}</option>
            }
          </select>
          <select class="input w-auto min-w-40 flex-1 sm:flex-none" aria-label="Ubicación" [value]="filtroUbicacion()" (change)="filtroUbicacion.set($any($event.target).value); pag.reiniciar()">
            <option value="">Ubicación: todas</option>
            @for (u of ubicaciones(); track u) {
              <option [value]="u" [selected]="filtroUbicacion() === u">{{ u }}</option>
            }
          </select>
          <div class="tabs ml-auto" role="tablist" aria-label="Vista">
            <button type="button" role="tab" class="tab" [attr.aria-selected]="vista() === 'tabla'" (click)="vista.set('tabla')">
              <app-icon nombre="lista" [tamano]="15" /> Tabla
            </button>
            <button type="button" role="tab" class="tab" [attr.aria-selected]="vista() === 'tarjetas'" (click)="vista.set('tarjetas')">
              <app-icon nombre="cuadricula" [tamano]="15" /> Tarjetas
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 border-b border-slate-300/40 bg-slate-500/5 px-4 py-2.5 text-[12.5px] text-slate-500">
          @if (chips().length) {
            <span>Filtros activos:</span>
            @for (chip of chips(); track chip.clave) {
              <span class="inline-flex h-6 items-center gap-1 rounded-full bg-indigo-50 pr-1 pl-2.5 font-semibold text-indigo-700 ring-1 ring-indigo-100">
                {{ chip.texto }}
                <button type="button" class="grid size-4 place-items-center rounded-full hover:bg-indigo-100" [attr.aria-label]="'Quitar filtro ' + chip.texto" (click)="quitarFiltro(chip.clave)">
                  <app-icon nombre="cerrar" [tamano]="11" />
                </button>
              </span>
            }
            <button type="button" class="font-semibold text-indigo-600 hover:underline" (click)="limpiarFiltros()">Limpiar todos</button>
          } @else {
            <span>Sin filtros aplicados</span>
          }
          <span class="ml-auto font-mono text-[11.5px] tabular-nums">{{ filtradas().length }} / {{ infraestructuras().length }} registros</span>
        </div>

        @if (filtradas().length) {
          @if (vista() === 'tabla') {
            <div class="relative overflow-x-auto">
              <table class="w-full border-separate border-spacing-0 text-[13.5px]">
                <thead>
                  <tr>
                    <th class="th">Tag / ID</th>
                    <th class="th">Activo</th>
                    <th class="th">Categoría</th>
                    <th class="th">Ubicación física</th>
                    <th class="th text-right">Incidencias</th>
                    <th class="th">Estado</th>
                    <th class="th text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody class="[&>tr:last-child>td]:border-b-0">
                  @for (infra of pag.items(); track infra.id) {
                    <tr class="cursor-pointer" (click)="detalleId.set(infra.id ?? null)">
                      <td class="td"><span class="code">{{ codigo('INF', infra.id) }}</span></td>
                      <td class="td max-w-[320px]">
                        <div class="flex items-center gap-3">
                          <span class="grid size-9 shrink-0 place-items-center rounded-lg ring-1 ring-inset" [class]="tono(tonoCategoria(infra.categoria.id)).tile"><app-icon nombre="server" [tamano]="16" /></span>
                          <span class="min-w-0">
                            <span class="block font-semibold text-slate-900">{{ infra.nombre }}</span>
                            <span class="block truncate text-[12.5px] text-slate-500">{{ infra.descripcion || 'Sin descripción' }}</span>
                          </span>
                        </div>
                      </td>
                      <td class="td">
                        <span class="badge badge-sm" [class]="tono(tonoCategoria(infra.categoria.id)).badge">
                          <span class="size-1.5 rounded-full" [class]="tono(tonoCategoria(infra.categoria.id)).dot"></span>{{ infra.categoria.nombre || 'Sin categoría' }}
                        </span>
                      </td>
                      <td class="td"><span class="flex items-center gap-1.5"><app-icon nombre="ubicacion" [tamano]="14" class="text-slate-400" />{{ infra.ubicacion }}</span></td>
                      <td class="td text-right whitespace-nowrap">
                        @if (abiertasDe(infra); as n) {
                          <span class="badge badge-sm bg-red-50 text-red-700 ring-red-200">{{ n }} {{ n === 1 ? 'abierta' : 'abiertas' }}</span>
                        } @else {
                          <span class="text-slate-400 tabular-nums">{{ incidenciasDe(infra).length }} total</span>
                        }
                      </td>
                      <td class="td"><app-estado-badge [estado]="infra.estado" /></td>
                      <td class="td text-right whitespace-nowrap" (click)="$event.stopPropagation()">
                        <div class="inline-flex gap-0.5">
                          <button type="button" class="btn-icon" title="Ver detalle" (click)="detalleId.set(infra.id ?? null)"><app-icon nombre="ver" [tamano]="16" /></button>
                          @if (auth.esAdmin()) {
                            <button type="button" class="btn-icon" title="Editar" (click)="abrirEditar(infra)"><app-icon nombre="editar" [tamano]="16" /></button>
                            <button type="button" class="btn-icon btn-icon-danger" title="Eliminar" (click)="pedirEliminar(infra)"><app-icon nombre="eliminar" [tamano]="16" /></button>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <div class="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              @for (infra of pag.items(); track infra.id) {
                <button
                  type="button"
                  class="flex flex-col rounded-xl bg-slate-500/5 p-4 text-left ring-1 ring-slate-300/50 transition hover:bg-slate-500/10 hover:ring-slate-400/60"
                  (click)="detalleId.set(infra.id ?? null)"
                >
                  <div class="flex items-start gap-3">
                    <span class="grid size-10 shrink-0 place-items-center rounded-lg ring-1 ring-inset" [class]="tono(tonoCategoria(infra.categoria.id)).tile"><app-icon nombre="server" [tamano]="18" /></span>
                    <span class="min-w-0 flex-1">
                      <span class="code mb-1">{{ codigo('INF', infra.id) }}</span>
                      <span class="block truncate font-semibold text-slate-900">{{ infra.nombre }}</span>
                    </span>
                    <app-estado-badge [estado]="infra.estado" [pequeno]="true" />
                  </div>
                  <p class="mt-3 line-clamp-2 min-h-9 text-[12.5px] text-slate-500">{{ infra.descripcion || 'Sin descripción' }}</p>
                  <div class="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-slate-300/40 pt-3 text-xs text-slate-500">
                    <span class="flex min-w-0 items-center gap-1"><app-icon nombre="ubicacion" [tamano]="13" /><span class="truncate">{{ infra.ubicacion }}</span></span>
                    @if (abiertasDe(infra); as n) {
                      <span class="badge badge-sm bg-red-50 text-red-700 ring-red-200">{{ n }} {{ n === 1 ? 'abierta' : 'abiertas' }}</span>
                    } @else {
                      <span>{{ infra.categoria.nombre }}</span>
                    }
                  </div>
                </button>
              }
            </div>
          }
          <app-paginador [paginador]="pag" entidad="activos" />
        } @else {
          <app-empty-state
            icono="server"
            [titulo]="infraestructuras().length ? 'Sin coincidencias' : 'Inventario vacío'"
            [mensaje]="infraestructuras().length ? 'Ajusta los filtros para ver más activos.' : 'Registra el primer activo para empezar a monitorearlo.'"
          >
            @if (chips().length) {
              <button type="button" class="btn btn-secondary btn-sm mt-2" (click)="limpiarFiltros()">Limpiar filtros</button>
            } @else if (auth.esAdmin()) {
              <button type="button" class="btn btn-primary btn-sm mt-2" (click)="abrirCrear()">
                <app-icon nombre="mas" [tamano]="14" /> Registrar el primer activo
              </button>
            }
          </app-empty-state>
        }
      </section>

      @if (infraestructuras().length) {
        <section class="escalonar mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <article class="card p-5">
            <h2 class="mb-4 text-[15px] font-semibold text-slate-900">Distribución por categoría</h2>
            <app-dona [segmentos]="segmentosCategoria()" etiquetaTotal="activos" [tamano]="148" />
          </article>
          <article class="card p-5">
            <h2 class="mb-4 text-[15px] font-semibold text-slate-900">Activos con más incidencias</h2>
            <div class="space-y-3.5">
              @for (r of ranking(); track r.infra.id) {
                <div>
                  <div class="mb-1.5 flex justify-between gap-3 text-[13px]"><span class="truncate font-semibold text-slate-700">{{ r.infra.nombre }}</span><span class="text-slate-500 tabular-nums">{{ r.total }}</span></div>
                  <div class="h-2 overflow-hidden rounded-full bg-slate-500/10"><div class="crecer-x h-full rounded-full bg-gradient-to-r from-red-500/70 to-red-500 shadow-[0_0_12px_rgb(239_68_68/0.35)] transition-[width] duration-700" [style.width.%]="r.ancho"></div></div>
                </div>
              } @empty {
                <p class="text-[13px] text-slate-500">Ningún activo tiene incidencias registradas.</p>
              }
            </div>
          </article>
          <article class="card p-5">
            <h2 class="mb-4 text-[15px] font-semibold text-slate-900">Activos por ubicación</h2>
            <div class="space-y-3.5">
              @for (u of porUbicacion(); track u.nombre) {
                <div>
                  <div class="mb-1.5 flex justify-between gap-3 text-[13px]"><span class="truncate font-semibold text-slate-700">{{ u.nombre }}</span><span class="text-slate-500 tabular-nums">{{ u.cantidad }}</span></div>
                  <div class="h-2 overflow-hidden rounded-full bg-slate-500/10"><div class="crecer-x h-full rounded-full bg-gradient-to-r from-indigo-500/70 to-indigo-500 shadow-[0_0_12px_rgb(99_102_241/0.35)] transition-[width] duration-700" [style.width.%]="u.ancho"></div></div>
                </div>
              }
            </div>
          </article>
        </section>
      }
    }

    <!-- ============ Formulario (asistente en 3 pasos) ============ -->
    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar activo tecnológico' : 'Registrar activo tecnológico'"
      [codigo]="editando() ? codigo('INF', editando()!.id) : siguienteCodigo()"
      [etiqueta]="editando() ? '' : 'Borrador activo'"
      subtitulo="Identificación, clasificación y ubicación física del activo en el inventario."
      icono="server"
      tono="azul"
      tamano="lg"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <!-- Pasos -->
        <div class="-mx-5 -mt-5 mb-5 flex items-center gap-1 overflow-x-auto border-b border-slate-300/40 bg-slate-500/5 px-5 sm:-mx-6 sm:px-6">
          @for (p of pasos; track p.n) {
            <button
              type="button"
              class="relative flex shrink-0 items-center gap-2 px-2 py-3 text-[13px] font-semibold whitespace-nowrap transition-colors"
              [class]="paso() === p.n ? 'text-indigo-700' : pasoCompleto(p.n) ? 'text-slate-700 hover:text-slate-900' : 'text-slate-400 hover:text-slate-600'"
              [attr.aria-current]="paso() === p.n ? 'step' : null"
              (click)="irAPaso(p.n)"
            >
              <span
                class="grid size-5 place-items-center rounded-full text-[11px] font-bold"
                [class]="paso() === p.n ? 'bg-marca text-white' : pasoCompleto(p.n) ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'"
              >
                @if (pasoCompleto(p.n) && paso() !== p.n) {
                  <app-icon nombre="check" [tamano]="11" [grosor]="3" />
                } @else {
                  {{ p.n }}
                }
              </span>
              {{ p.titulo }}
              @if (paso() === p.n) {
                <span class="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-marca"></span>
              }
            </button>
            @if (!$last) {
              <app-icon nombre="derecha" [tamano]="14" class="shrink-0 text-slate-300" />
            }
          }
          <span class="ml-auto hidden shrink-0 pl-4 text-[11.5px] font-medium text-slate-400 sm:block">Paso {{ paso() }} de 3</span>
        </div>

        <!-- Paso 1 · Información general -->
        @if (paso() === 1) {
          <section class="animate-fade-in">
            <h3 class="section-title"><app-icon nombre="etiqueta" [tamano]="15" class="text-indigo-600" /> Identificación y clasificación</h3>
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label class="field-label" for="nombre">Nombre del activo <span class="req">*</span>
                  <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ formulario.controls.nombre.value.length }}/150</span>
                </label>
                <div class="relative">
                  <app-icon nombre="server" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                  <input id="nombre" class="input pl-9" formControlName="nombre" maxlength="150" placeholder="Ej. Servidor Dell PowerEdge R750xs" autofocus />
                </div>
                @if (invalido('nombre')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> El nombre es obligatorio.</p>
                } @else {
                  <p class="hint-text">Denominación técnica reconocible por el equipo (modelo, función o hostname).</p>
                }
              </div>

              <div class="sm:col-span-2">
                <label class="field-label" for="categoria">Categoría de infraestructura <span class="req">*</span></label>
                <div class="relative">
                  <app-icon nombre="capas" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                  <select id="categoria" class="input pl-9" formControlName="categoriaId">
                    <option [ngValue]="null" disabled>Selecciona una categoría…</option>
                    @for (c of categoriasOpciones(); track c.id) {
                      <option [ngValue]="c.id">{{ c.nombre }}{{ c.estadoActivo ? '' : ' (inactiva)' }}</option>
                    }
                  </select>
                </div>
                @if (invalido('categoriaId')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Selecciona la categoría.</p>
                } @else if (!categoriasOpciones().length) {
                  <p class="hint-text">No hay categorías activas. <a routerLink="/configuracion" [queryParams]="{ tab: 'categorias' }" class="font-semibold text-indigo-600 hover:underline" (click)="cerrarModal()">Crear una en Categorías</a>.</p>
                } @else if (categoriaSeleccionada(); as c) {
                  <p class="hint-text">{{ c.descripcion || 'Sin descripción' }} · {{ activosEnCategoria(c.id) }} activos registrados en esta categoría.</p>
                }
              </div>
            </div>

            <span class="field-label mt-5">Estado operativo inicial <span class="req">*</span></span>
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
              @for (e of estadosOpciones(); track e.valor) {
                <label
                  class="flex items-center gap-2 rounded-xl p-3 text-[13px] font-semibold text-slate-900 ring-1 transition"
                  [class]="formulario.controls.estado.value === e.valor ? tono(e.tono).selected : 'bg-slate-500/5 ring-slate-300/60 hover:ring-slate-400/70'"
                >
                  <input type="radio" class="sr-only" formControlName="estado" [value]="e.valor" />
                  <span class="size-1.5 rounded-full" [class]="tono(e.tono).dot"></span>{{ e.etiqueta }}
                </label>
              }
            </div>
          </section>
        }

        <!-- Paso 2 · Ubicación -->
        @if (paso() === 2) {
          <section class="animate-fade-in">
            <h3 class="section-title"><app-icon nombre="ubicacion" [tamano]="15" class="text-indigo-600" /> Ubicación física</h3>
            <label class="field-label" for="ubicacion">Datacenter, sede o rack <span class="req">*</span>
              <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ formulario.controls.ubicacion.value.length }}/150</span>
            </label>
            <div class="relative">
              <app-icon nombre="ubicacion" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <input id="ubicacion" class="input pl-9" formControlName="ubicacion" maxlength="150" list="ubicaciones-existentes" placeholder="Ej. Datacenter DC-01 · Rack A-04 (U22–U24)" />
            </div>
            <datalist id="ubicaciones-existentes">
              @for (u of ubicaciones(); track u) {
                <option [value]="u"></option>
              }
            </datalist>
            @if (invalido('ubicacion')) {
              <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> La ubicación es obligatoria.</p>
            } @else {
              <p class="hint-text">Usa el mismo formato que el resto del inventario para que los filtros por ubicación funcionen bien.</p>
            }

            @if (ubicacionesFrecuentes().length) {
              <p class="mt-5 mb-2 text-xs font-semibold text-slate-500">Ubicaciones ya registradas</p>
              <div class="grid gap-2 sm:grid-cols-2">
                @for (u of ubicacionesFrecuentes(); track u.nombre) {
                  <button
                    type="button"
                    class="flex items-center gap-2.5 rounded-xl p-3 text-left ring-1 transition"
                    [class]="formulario.controls.ubicacion.value.trim() === u.nombre ? 'bg-indigo-50 ring-2 ring-indigo-500' : 'bg-slate-500/5 ring-slate-300/60 hover:ring-slate-400/70'"
                    (click)="usarUbicacion(u.nombre)"
                  >
                    <app-icon nombre="ubicacion" [tamano]="15" class="text-slate-400" />
                    <span class="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-800">{{ u.nombre }}</span>
                    <span class="text-[11.5px] text-slate-400 tabular-nums">{{ u.cantidad }} {{ u.cantidad === 1 ? 'activo' : 'activos' }}</span>
                  </button>
                }
              </div>
            }
          </section>
        }

        <!-- Paso 3 · Especificaciones y resumen -->
        @if (paso() === 3) {
          <section class="animate-fade-in">
            <h3 class="section-title">
              <app-icon nombre="info" [tamano]="15" class="text-indigo-600" /> Especificaciones y documentación
              <span class="ml-auto font-medium tracking-normal normal-case">Opcional</span>
            </h3>
            <label class="field-label" for="descripcion">Detalles de hardware y configuración
              <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ formulario.controls.descripcion.value.length }}/500</span>
            </label>
            <div class="mb-2 flex flex-wrap items-center gap-1.5">
              <span class="text-[11.5px] text-slate-400">Plantillas rápidas:</span>
              @for (pl of plantillas; track pl) {
                <button type="button" class="rounded-md bg-slate-100 px-2 py-1 text-[11.5px] font-semibold text-slate-600 ring-1 ring-slate-300/50 transition hover:bg-indigo-50 hover:text-indigo-700 hover:ring-indigo-200" (click)="insertarPlantilla(pl, detalles)">
                  + {{ pl }}
                </button>
              }
            </div>
            <textarea
              #detalles
              id="descripcion"
              class="input font-mono text-[13px]"
              rows="5"
              formControlName="descripcion"
              maxlength="500"
              placeholder="Modelo, número de serie, dirección IP, garantía u otros detalles relevantes…"
            ></textarea>
            <p class="hint-text">Se guarda en la descripción del activo. Las plantillas añaden una línea con su etiqueta.</p>

            <!-- Resumen -->
            <div class="mt-5 rounded-xl bg-slate-500/5 p-4 ring-1 ring-slate-300/50">
              <p class="section-title mb-3"><app-icon nombre="check" [tamano]="14" class="text-emerald-600" /> Resumen antes de {{ editando() ? 'guardar' : 'registrar' }}</p>
              <dl class="grid grid-cols-1 gap-x-5 gap-y-3 text-[13px] sm:grid-cols-2">
                <div><dt class="text-[11.5px] text-slate-500">Nombre</dt><dd class="font-semibold text-slate-900">{{ formulario.controls.nombre.value || '—' }}</dd></div>
                <div><dt class="text-[11.5px] text-slate-500">Categoría</dt><dd class="font-semibold text-slate-900">{{ categoriaSeleccionada()?.nombre || '—' }}</dd></div>
                <div><dt class="text-[11.5px] text-slate-500">Ubicación</dt><dd class="font-semibold text-slate-900">{{ formulario.controls.ubicacion.value || '—' }}</dd></div>
                <div><dt class="text-[11.5px] text-slate-500">Estado inicial</dt><dd class="mt-0.5"><app-estado-badge [estado]="formulario.controls.estado.value" [pequeno]="true" /></dd></div>
              </dl>
            </div>
          </section>
        }

        <footer [class]="pie">
          @if (!editando() && borradorGuardado()) {
            <span class="flex items-center gap-1.5 text-xs text-slate-500">
              <app-icon nombre="check" [tamano]="14" class="text-emerald-500" />
              Borrador guardado · {{ borradorGuardado() }}
            </span>
          } @else {
            <small class="text-xs text-slate-500"><span class="req">*</span> Campos obligatorios</small>
          }
          <div class="ml-auto flex flex-wrap gap-2">
            @if (!editando() && borradorGuardado()) {
              <button type="button" class="btn btn-ghost" (click)="descartarBorrador()">Descartar</button>
            } @else {
              <button type="button" class="btn btn-secondary" (click)="cerrarModal()">Cancelar</button>
            }
            @if (paso() > 1) {
              <button type="button" class="btn btn-secondary" (click)="anterior()">
                <app-icon nombre="derecha" [tamano]="15" class="rotate-180" /> Atrás
              </button>
            }
            @if (paso() < 3 && !editando()) {
              <button type="button" class="btn btn-primary" (click)="siguiente()">
                Siguiente <app-icon nombre="derecha" [tamano]="15" />
              </button>
            } @else {
              <button type="submit" class="btn btn-primary" [disabled]="guardando()">
                @if (guardando()) {
                  <span class="spinner"></span>
                } @else {
                  <app-icon nombre="check" [tamano]="16" />
                }
                {{ editando() ? 'Guardar cambios' : 'Registrar activo en inventario' }}
              </button>
            }
          </div>
        </footer>
      </form>
    </app-modal>

    <!-- ============ Detalle ============ -->
    <app-drawer
      [abierto]="!!detalle()"
      [titulo]="detalle()?.nombre ?? ''"
      [subtitulo]="detalle()?.categoria?.nombre ?? ''"
      [codigo]="codigo('INF', detalle()?.id)"
      icono="server"
      [tono]="meta(detalle()?.estado).tono"
      (cerrar)="detalleId.set(null)"
    >
      @if (detalle(); as infra) {
        <app-estado-badge cabecera [estado]="infra.estado" />
      }
      @if (detalle(); as infra) {
        <dl class="grid grid-cols-2 gap-x-5 gap-y-4">
          <div><dt class="eyebrow mb-1 text-slate-400">Categoría</dt><dd class="font-medium text-slate-900">{{ infra.categoria.nombre || '—' }}</dd></div>
          <div><dt class="eyebrow mb-1 text-slate-400">Ubicación</dt><dd class="font-medium text-slate-900">{{ infra.ubicacion }}</dd></div>
          <div><dt class="eyebrow mb-1 text-slate-400">Incidencias abiertas</dt><dd class="text-lg font-semibold text-slate-900 tabular-nums">{{ abiertasDe(infra) }}</dd></div>
          <div><dt class="eyebrow mb-1 text-slate-400">Incidencias históricas</dt><dd class="text-lg font-semibold text-slate-900 tabular-nums">{{ incidenciasDe(infra).length }}</dd></div>
        </dl>

        <h3 [class]="tsec"><app-icon nombre="info" [tamano]="16" class="text-slate-400" /> Descripción</h3>
        <p class="text-[13.5px] leading-relaxed whitespace-pre-wrap text-slate-600">{{ infra.descripcion || 'Sin descripción registrada.' }}</p>

        <h3 [class]="tsec">
          <app-icon nombre="alerta" [tamano]="16" class="text-slate-400" /> Incidencias del activo
          <span class="badge badge-sm ml-auto bg-slate-100 text-slate-600 ring-slate-300/50">{{ incidenciasDe(infra).length }}</span>
        </h3>
        <div class="space-y-2">
          @for (inc of incidenciasDe(infra); track inc.id) {
            <a class="flex items-center gap-3 rounded-xl p-3 ring-1 ring-slate-300/50 transition hover:bg-slate-500/5 hover:ring-slate-300" [routerLink]="['/incidencias']" [queryParams]="{ ver: inc.id }">
              <span class="code">{{ codigo('INC', inc.id) }}</span>
              <span class="min-w-0 flex-1">
                <span class="block truncate font-semibold text-slate-900">{{ inc.titulo }}</span>
                <span class="block text-xs text-slate-500">Reportó {{ inc.usuario?.nombre || '—' }}</span>
              </span>
              <app-estado-badge [estado]="inc.estado" [pequeno]="true" />
            </a>
          } @empty {
            <p class="text-[13px] text-slate-500">Este activo no tiene incidencias registradas.</p>
          }
        </div>
      }

      <ng-container pie>
        @if (detalle(); as infra) {
          <a class="btn btn-secondary mr-auto" [routerLink]="['/incidencias']" [queryParams]="{ nueva: 1, infra: infra.id }">
            <app-icon nombre="alerta" [tamano]="15" /> Reportar incidencia
          </a>
          @if (auth.esAdmin()) {
            <button type="button" class="btn btn-primary" (click)="abrirEditar(infra)">
              <app-icon nombre="editar" [tamano]="15" /> Editar
            </button>
          }
        }
      </ng-container>
    </app-drawer>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      [procesando]="eliminando()"
      titulo="Eliminar activo"
      [mensaje]="'Se eliminará ' + codigo('INF', seleccionada()?.id) + ' · ' + (seleccionada()?.nombre || '') + '.'"
      [detalle]="avisoEliminar()"
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class InfraestructuraComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly infraestructuraService = inject(InfraestructuraService);
  private readonly categoriaService = inject(CategoriaInfraestructuraService);
  private readonly incidenciaService = inject(IncidenciaService);
  private readonly contadores = inject(ContadoresService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly estados = ESTADOS_INFRAESTRUCTURA;
  readonly codigo = codigo;
  readonly tono = tono;
  readonly pie = PIE_MODAL;
  readonly tsec = TITULO_SECCION;
  readonly meta = metaEstado;

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly eliminando = signal(false);
  readonly infraestructuras = signal<Infraestructura[]>([]);
  readonly categorias = signal<CategoriaInfraestructura[]>([]);
  readonly incidencias = signal<Incidencia[]>([]);

  readonly filtro = signal('');
  readonly filtroCategoria = signal('');
  readonly filtroEstado = signal('');
  readonly filtroUbicacion = signal('');
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<Infraestructura | null>(null);
  readonly seleccionada = signal<Infraestructura | null>(null);
  readonly detalleId = signal<number | null>(null);
  readonly vista = signal<'tabla' | 'tarjetas'>('tabla');

  /* ---------- Asistente de registro ---------- */
  readonly paso = signal(1);
  readonly pasos = [
    { n: 1, titulo: 'Información general' },
    { n: 2, titulo: 'Ubicación' },
    { n: 3, titulo: 'Especificaciones' },
  ];
  /** Datos del mockup que no tienen columna propia: se guardan en la descripción. */
  readonly plantillas = ['Nº de serie', 'Modelo', 'Dirección IP', 'Garantía hasta', 'Responsable'];
  readonly borradorGuardado = signal('');

  readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    categoriaId: [null as number | null, [Validators.required]],
    ubicacion: ['', [Validators.required, Validators.maxLength(150)]],
    estado: ['ACTIVO', [Validators.required]],
    descripcion: ['', [Validators.maxLength(500)]],
  });

  private readonly destroyRef = inject(DestroyRef);
  private readonly valores = toSignal(this.formulario.valueChanges, { initialValue: this.formulario.getRawValue() });

  readonly detalle = computed(() => this.infraestructuras().find((i) => i.id === this.detalleId()) ?? null);

  /** Código que tendrá el activo (vista previa; el id real lo asigna la BD). */
  readonly siguienteCodigo = computed(() =>
    codigo('INF', Math.max(0, ...this.infraestructuras().map((i) => i.id ?? 0)) + 1),
  );

  readonly categoriaSeleccionada = computed(
    () => this.categorias().find((c) => c.id === this.valores().categoriaId) ?? null,
  );

  readonly ubicacionesFrecuentes = computed(() => {
    const conteo = new Map<string, number>();
    for (const i of this.infraestructuras()) {
      const u = i.ubicacion?.trim();
      if (u) conteo.set(u, (conteo.get(u) ?? 0) + 1);
    }
    return [...conteo.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([nombre, cantidad]) => ({ nombre, cantidad }));
  });

  readonly ubicaciones = computed(() =>
    [...new Set(this.infraestructuras().map((i) => i.ubicacion?.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')),
  );

  private readonly incidenciasPorInfra = computed(() => {
    const mapa = new Map<number, Incidencia[]>();
    for (const inc of this.incidencias()) {
      const id = inc.infraestructura?.id;
      if (id != null) {
        mapa.set(id, [...(mapa.get(id) ?? []), inc]);
      }
    }
    return mapa;
  });

  readonly activosConIncidencias = computed(
    () => this.infraestructuras().filter((i) => this.abiertasDe(i) > 0).length,
  );

  readonly categoriasOpciones = computed(() => {
    const actual = this.editando()?.categoria?.id;
    return this.categorias().filter((c) => c.estadoActivo || c.id === actual);
  });

  readonly estadosOpciones = computed(() => {
    const actual = (this.editando()?.estado || '').toUpperCase();
    return actual && !ESTADOS_INFRAESTRUCTURA.some((e) => e.valor === actual)
      ? [...ESTADOS_INFRAESTRUCTURA, metaEstado(actual)]
      : ESTADOS_INFRAESTRUCTURA;
  });

  readonly filtradas = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    const categoria = Number(this.filtroCategoria()) || null;
    const estado = this.filtroEstado();
    const ubicacion = this.filtroUbicacion();
    return this.infraestructuras()
      .filter((i) => {
        if (categoria && i.categoria?.id !== categoria) return false;
        if (estado && (i.estado || '').toUpperCase() !== estado) return false;
        if (ubicacion && i.ubicacion?.trim() !== ubicacion) return false;
        if (!texto) return true;
        return [codigo('INF', i.id), i.nombre, i.ubicacion, i.descripcion, i.categoria?.nombre]
          .join(' ')
          .toLowerCase()
          .includes(texto);
      })
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  });

  readonly pag = new Paginador(this.filtradas, 10);

  readonly chips = computed(() => {
    const lista: { clave: string; texto: string }[] = [];
    if (this.filtro().trim()) lista.push({ clave: 'texto', texto: `“${this.filtro().trim()}”` });
    if (this.filtroCategoria()) {
      const c = this.categorias().find((x) => String(x.id) === this.filtroCategoria());
      lista.push({ clave: 'categoria', texto: `Categoría: ${c?.nombre ?? ''}` });
    }
    if (this.filtroEstado()) lista.push({ clave: 'estado', texto: `Estado: ${metaEstado(this.filtroEstado()).etiqueta}` });
    if (this.filtroUbicacion()) lista.push({ clave: 'ubicacion', texto: `Ubicación: ${this.filtroUbicacion()}` });
    return lista;
  });

  readonly distribucion = computed(() => {
    const total = this.infraestructuras().length || 1;
    const conteo = new Map<number, { nombre: string; cantidad: number }>();
    for (const i of this.infraestructuras()) {
      const id = i.categoria?.id ?? -1;
      const actual = conteo.get(id) ?? { nombre: i.categoria?.nombre || 'Sin categoría', cantidad: 0 };
      actual.cantidad++;
      conteo.set(id, actual);
    }
    return [...conteo.entries()]
      .map(([id, v]) => ({ ...v, tono: this.tonoCategoria(id), porcentaje: Math.round((v.cantidad / total) * 100) }))
      .sort((a, b) => b.cantidad - a.cantidad);
  });

  readonly segmentosCategoria = computed(() =>
    this.distribucion().map((d) => ({ etiqueta: d.nombre, valor: d.cantidad, color: COLOR_TONO[d.tono] })),
  );

  readonly ranking = computed(() => {
    const lista = this.infraestructuras()
      .map((infra) => ({ infra, total: this.incidenciasDe(infra).length }))
      .filter((r) => r.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 4);
    const max = Math.max(1, ...lista.map((r) => r.total));
    return lista.map((r) => ({ ...r, ancho: (r.total / max) * 100 }));
  });

  readonly porUbicacion = computed(() => {
    const conteo = new Map<string, number>();
    for (const i of this.infraestructuras()) {
      const u = i.ubicacion?.trim() || '—';
      conteo.set(u, (conteo.get(u) ?? 0) + 1);
    }
    const lista = [...conteo.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const max = Math.max(1, ...lista.map(([, n]) => n));
    return lista.map(([nombre, cantidad]) => ({ nombre, cantidad, ancho: (cantidad / max) * 100 }));
  });

  readonly avisoEliminar = computed(() => {
    const n = this.seleccionada() ? this.incidenciasDe(this.seleccionada()!).length : 0;
    return n
      ? `Atención: sus ${n} incidencia(s) ya cerradas también se eliminarán, junto con su historial y comentarios.`
      : 'Esta acción no se puede deshacer.';
  });

  constructor() {
    // Autoguardado del borrador mientras se registra un activo nuevo.
    this.formulario.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.modalAbierto() && !this.editando() && this.formulario.dirty) {
        this.escribirBorrador();
      }
    });
  }

  ngOnInit(): void {
    // Llegada desde Categorías: ?categoria=ID aplica el filtro.
    const categoria = this.route.snapshot.queryParamMap.get('categoria');
    if (categoria) {
      this.filtroCategoria.set(categoria);
    }
    this.cargar();
  }

  tonoCategoria(id?: number | null): Tono {
    if (id == null || id < 0) {
      return 'gris';
    }
    return TONOS_CATEGORIA[id % TONOS_CATEGORIA.length];
  }

  contar(estado: string): number {
    return this.infraestructuras().filter((i) => (i.estado || '').toUpperCase() === estado).length;
  }

  porcentaje(estado: string): number {
    const total = this.infraestructuras().length;
    return total ? Math.round((this.contar(estado) / total) * 100) : 0;
  }

  incidenciasDe(infra: Infraestructura): Incidencia[] {
    return this.incidenciasPorInfra().get(infra.id ?? -1) ?? [];
  }

  abiertasDe(infra: Infraestructura): number {
    return this.incidenciasDe(infra).filter((i) => incidenciaActiva(i.estado)).length;
  }

  quitarFiltro(clave: string): void {
    ({ texto: this.filtro, categoria: this.filtroCategoria, estado: this.filtroEstado, ubicacion: this.filtroUbicacion })[
      clave as 'texto'
    ].set('');
    this.pag.reiniciar();
  }

  limpiarFiltros(): void {
    this.filtro.set('');
    this.filtroCategoria.set('');
    this.filtroEstado.set('');
    this.filtroUbicacion.set('');
    this.pag.reiniciar();
  }

  invalido(campo: 'nombre' | 'categoriaId' | 'ubicacion'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(): void {
    if (!this.auth.esAdmin()) {
      this.toast.info('Solo los administradores pueden registrar activos. Solicita el alta a un administrador.');
      return;
    }
    this.editando.set(null);
    this.paso.set(1);
    this.borradorGuardado.set('');
    this.formulario.reset({ nombre: '', categoriaId: null, ubicacion: '', estado: 'ACTIVO', descripcion: '' });
    const borrador = this.leerBorrador();
    if (borrador) {
      this.formulario.patchValue(borrador);
      this.formulario.markAsDirty();
      this.borradorGuardado.set('restaurado');
      this.toast.info('Se restauró el borrador que dejaste sin terminar.');
    }
    this.modalAbierto.set(true);
  }

  activosEnCategoria(id?: number): number {
    return this.infraestructuras().filter((i) => i.categoria?.id === id).length;
  }

  /* ---------- Navegación del asistente ---------- */
  private readonly camposPaso: Record<number, ('nombre' | 'categoriaId' | 'estado' | 'ubicacion')[]> = {
    1: ['nombre', 'categoriaId', 'estado'],
    2: ['ubicacion'],
    3: [],
  };

  pasoCompleto(n: number): boolean {
    return this.camposPaso[n].every((c) => this.formulario.controls[c].valid) && (n < this.paso() || !!this.editando());
  }

  private validarPaso(n: number): boolean {
    const campos = this.camposPaso[n];
    campos.forEach((c) => this.formulario.controls[c].markAsTouched());
    return campos.every((c) => this.formulario.controls[c].valid);
  }

  siguiente(): void {
    if (this.validarPaso(this.paso())) {
      this.paso.update((p) => Math.min(3, p + 1));
    }
  }

  anterior(): void {
    this.paso.update((p) => Math.max(1, p - 1));
  }

  irAPaso(n: number): void {
    // Al editar se navega libremente; al crear, solo si los pasos previos son válidos.
    if (this.editando() || n <= this.paso()) {
      this.paso.set(n);
      return;
    }
    for (let i = this.paso(); i < n; i++) {
      if (!this.validarPaso(i)) {
        this.paso.set(i);
        return;
      }
    }
    this.paso.set(n);
  }

  usarUbicacion(ubicacion: string): void {
    this.formulario.controls.ubicacion.setValue(ubicacion);
    this.formulario.controls.ubicacion.markAsDirty();
  }

  insertarPlantilla(etiqueta: string, area: HTMLTextAreaElement): void {
    const control = this.formulario.controls.descripcion;
    const actual = control.value;
    const nuevo = (actual && !actual.endsWith('\n') ? actual + '\n' : actual) + `${etiqueta}: `;
    if (nuevo.length > 500) {
      this.toast.warning('La descripción admite como máximo 500 caracteres.');
      return;
    }
    control.setValue(nuevo);
    control.markAsDirty();
    queueMicrotask(() => {
      area.focus();
      area.setSelectionRange(nuevo.length, nuevo.length);
    });
  }

  /* ---------- Borrador (solo en este navegador) ---------- */
  private readonly claveBorrador = 'fixora.borrador.activo';

  private escribirBorrador(): void {
    try {
      localStorage.setItem(this.claveBorrador, JSON.stringify(this.formulario.getRawValue()));
      this.borradorGuardado.set(new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }));
    } catch {
      // Almacenamiento no disponible: el formulario sigue funcionando sin borrador.
    }
  }

  private leerBorrador(): Partial<ReturnType<typeof this.formulario.getRawValue>> | null {
    try {
      const crudo = localStorage.getItem(this.claveBorrador);
      return crudo ? JSON.parse(crudo) : null;
    } catch {
      return null;
    }
  }

  private borrarBorrador(): void {
    try {
      localStorage.removeItem(this.claveBorrador);
    } catch {
      // Sin almacenamiento: nada que limpiar.
    }
    this.borradorGuardado.set('');
  }

  descartarBorrador(): void {
    this.borrarBorrador();
    this.cerrarModal();
    this.toast.info('Borrador descartado.');
  }

  abrirEditar(infra: Infraestructura): void {
    this.editando.set(infra);
    this.paso.set(1);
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
    // Enter en un paso intermedio avanza en lugar de enviar.
    if (!this.editando() && this.paso() < 3) {
      this.siguiente();
      return;
    }
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      const pasoInvalido = [1, 2].find((n) => this.camposPaso[n].some((c) => this.formulario.controls[c].invalid));
      if (pasoInvalido) {
        this.paso.set(pasoInvalido);
      }
      return;
    }
    const v = this.formulario.getRawValue();
    const payload: Infraestructura = {
      nombre: v.nombre.trim(),
      ubicacion: v.ubicacion.trim(),
      estado: v.estado,
      descripcion: v.descripcion.trim() || null,
      categoria: { id: v.categoriaId! } as CategoriaInfraestructura,
    };
    const original = this.editando();
    this.guardando.set(true);
    const peticion = original
      ? this.infraestructuraService.actualizar(original.id!, { ...payload, id: original.id })
      : this.infraestructuraService.crear(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success(original ? 'Activo actualizado' : `Activo registrado en el inventario`);
        if (!original) {
          this.borrarBorrador();
        }
        this.cerrarModal();
        this.cargar();
      },
      error: () => {
        this.guardando.set(false);
      },
    });
  }

  pedirEliminar(infra: Infraestructura): void {
    const abiertas = this.abiertasDe(infra);
    if (abiertas > 0) {
      this.toast.warning(
        `"${infra.nombre}" tiene ${abiertas} incidencia(s) abierta(s). Resuélvelas antes de eliminar el activo.`,
      );
      return;
    }
    this.seleccionada.set(infra);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const infra = this.seleccionada();
    if (!infra?.id) {
      return;
    }
    this.eliminando.set(true);
    this.infraestructuraService.eliminar(infra.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
        this.seleccionada.set(null);
        if (this.detalleId() === infra.id) {
          this.detalleId.set(null);
        }
        this.toast.success('Activo eliminado');
        this.cargar();
      },
      error: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
      },
    });
  }

  private cargar(): void {
    if (!this.infraestructuras().length) {
      this.cargando.set(true);
    }
    const vacio = catchError(() => of([]));
    forkJoin({
      infraestructuras: this.infraestructuraService.listar(),
      categorias: this.categoriaService.listar().pipe(vacio),
      incidencias: this.incidenciaService.listar().pipe(vacio),
    }).subscribe({
      next: (d) => {
        this.infraestructuras.set(d.infraestructuras);
        this.categorias.set(d.categorias as CategoriaInfraestructura[]);
        this.incidencias.set(d.incidencias as Incidencia[]);
        this.cargando.set(false);
        this.contadores.refrescar();
      },
      error: () => this.cargando.set(false),
    });
  }
}
