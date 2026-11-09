import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ComentarioIncidencia } from '../../core/models/comentario-incidencia.model';
import { HistorialEstado } from '../../core/models/historial-estado.model';
import { Incidencia } from '../../core/models/incidencia.model';
import { Infraestructura } from '../../core/models/infraestructura.model';
import { Mantenimiento } from '../../core/models/mantenimiento.model';
import { MaterialUsado } from '../../core/models/material-usado.model';
import { Tecnico } from '../../core/models/tecnico.model';
import { CacheHttpService } from '../../core/interceptors/cache.interceptor';
import { AuthService } from '../../core/services/auth.service';
import { ComentarioIncidenciaService } from '../../core/services/comentario-incidencia.service';
import { HistorialEstadoService } from '../../core/services/historial-estado.service';
import { IncidenciaService } from '../../core/services/incidencia.service';
import { InfraestructuraService } from '../../core/services/infraestructura.service';
import { MantenimientoService } from '../../core/services/mantenimiento.service';
import { MaterialUsadoService } from '../../core/services/material-usado.service';
import {
  ESTADOS_INCIDENCIA,
  Tono,
  codigo,
  tono,
  formatoMoneda,
  incidenciaActiva,
  iniciales,
  mantenimientoActivo,
  metaEstado,
  tonoAvatar,
} from '../../core/util/constantes';
import { aFecha, formatoDuracion, haceCuanto, horasEntre } from '../../core/util/fechas';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { EstadoBadgeComponent } from '../../shared/components/estado-badge/estado-badge.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

interface Evento {
  clave: string;
  fecha: string | undefined;
  tono: Tono;
  tipo: 'estado' | 'comentario';
  autor: string;
  incidenciaId?: number;
  anterior?: string;
  nuevo?: string;
  texto?: string;
}

const PESO_ESTADO: Record<string, number> = { ABIERTA: 0, EN_PROGRESO: 1, PENDIENTE: 2 };
const PESO_INFRA: Record<string, number> = { CRITICO: 0, MANTENIMIENTO: 1, INACTIVO: 2, ACTIVO: 3 };

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    PageHeaderComponent,
    KpiCardComponent,
    EstadoBadgeComponent,
    SpinnerComponent,
    EmptyStateComponent,
    IconComponent,
  ],
  template: `
    <app-page-header
      seccion="Centro de mando"
      [titulo]="saludo()"
      subtitulo="Supervisión de infraestructura, incidencias abiertas y trabajo técnico en curso."
    >
      @if (actualizado()) {
        <span class="inline-flex h-9 items-center gap-2 rounded-lg bg-superficie px-3 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
          <span class="relative flex size-2">
            <span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
          </span>
          Datos al {{ actualizado() }}
        </span>
      }
      <button type="button" class="btn btn-secondary" (click)="cargar(true)" [disabled]="cargando()">
        <app-icon nombre="recargar" [tamano]="16" />
        Actualizar
      </button>
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando() && errorCarga()) {
      <div role="alert" class="mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-800 ring-1 ring-red-200">
        <app-icon nombre="alerta" [tamano]="18" class="shrink-0 text-red-600" />
        <p class="min-w-0 flex-1">
          <strong class="font-semibold">No se pudieron cargar todos los datos.</strong>
          Verifica la conexión con el backend; algunos indicadores pueden estar incompletos.
        </p>
        <button type="button" class="btn btn-secondary btn-sm" (click)="cargar(true)">
          <app-icon nombre="recargar" [tamano]="14" /> Reintentar
        </button>
      </div>
    }

    @if (!cargando()) {
      <section class="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Indicadores clave">
        <app-kpi-card etiqueta="Activos de infraestructura" [valor]="infraestructuras().length" unidad="registrados" icono="server" tono="azul">
          <ng-container pie>
            <span class="flex items-center gap-1.5"><span class="size-1.5 rounded-full bg-emerald-500"></span>{{ disponibilidad() }}% operativos</span>
            @if (activosCriticos() > 0) {
              <span class="badge badge-sm bg-red-50 text-red-700 ring-red-200">{{ activosCriticos() }} críticos</span>
            } @else {
              <span class="badge badge-sm bg-emerald-50 text-emerald-700 ring-emerald-200">Sin críticos</span>
            }
          </ng-container>
        </app-kpi-card>

        <app-kpi-card etiqueta="Incidencias activas" [valor]="incidenciasActivas().length" unidad="abiertas" icono="alerta" tono="rojo">
          <ng-container pie>
            <span class="flex flex-wrap gap-1">
              @for (e of desgloseActivas(); track e.valor) {
                <span class="badge badge-sm rounded-md" [class]="tono(e.tono).badge">{{ e.cantidad }} {{ e.etiqueta }}</span>
              } @empty {
                <span>Todo bajo control</span>
              }
            </span>
          </ng-container>
        </app-kpi-card>

        <app-kpi-card etiqueta="Mantenimientos en curso" [valor]="mantenimientosActivos().length" unidad="órdenes" icono="llave" tono="violeta">
          <ng-container pie>
            <span class="flex items-center gap-1.5"><span class="size-1.5 rounded-full bg-indigo-500"></span>{{ enEjecucion() }} en ejecución</span>
            <span class="flex items-center gap-1.5"><span class="size-1.5 rounded-full bg-violet-500"></span>{{ programados() }} {{ programados() === 1 ? 'programado' : 'programados' }}</span>
          </ng-container>
        </app-kpi-card>

        <app-kpi-card etiqueta="Tiempo medio de intervención" [valor]="tiempoMedio()" icono="reloj" tono="verde">
          <ng-container pie>
            <span>{{ completadosConFecha() }} {{ completadosConFecha() === 1 ? 'completado' : 'completados' }}</span>
            <span class="badge badge-sm bg-slate-100 text-slate-600 ring-slate-200" title="Suma de cantidad × costo unitario">{{ costoTotal() }} materiales</span>
          </ng-container>
        </app-kpi-card>
      </section>


      <!-- Panel personal según el rol -->
      <section class="card relative mb-5 animate-aparecer overflow-hidden">
        <div class="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#6366f1] to-[#7c3aed]" aria-hidden="true"></div>
        <div class="grid grid-cols-1 gap-0 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div class="relative overflow-hidden border-b border-slate-200 p-5 lg:border-r lg:border-b-0">
            <div class="reticula pointer-events-none absolute inset-0 opacity-70" aria-hidden="true"></div>
            <div class="relative">
              <p class="eyebrow text-indigo-600">Tu espacio · {{ rolEtiqueta() }}</p>
              @switch (rolActual()) {
                @case ('ADMIN') {
                  <h2 class="mt-1 text-lg font-bold text-slate-900">Atención requerida</h2>
                  <p class="mt-1 text-[13px] text-slate-500">Lo que necesita una decisión del administrador.</p>
                  <div class="mt-4 grid grid-cols-3 gap-2">
                    <a routerLink="/incidencias" [queryParams]="{ asignacion: 'sin' }" class="rounded-xl bg-superficie p-3 ring-1 ring-slate-200 transition hover:ring-amber-300">
                      <strong class="block text-xl font-extrabold text-amber-600 tabular-nums">{{ sinAsignar().length }}</strong>
                      <span class="text-[11.5px] leading-tight text-slate-500">Sin técnico</span>
                    </a>
                    <a routerLink="/infraestructura" class="rounded-xl bg-superficie p-3 ring-1 ring-slate-200 transition hover:ring-red-300">
                      <strong class="block text-xl font-extrabold text-red-600 tabular-nums">{{ activosCriticos() }}</strong>
                      <span class="text-[11.5px] leading-tight text-slate-500">Activos críticos</span>
                    </a>
                    <a routerLink="/mantenimientos" class="rounded-xl bg-superficie p-3 ring-1 ring-slate-200 transition hover:ring-indigo-300">
                      <strong class="block text-xl font-extrabold text-indigo-600 tabular-nums">{{ enEjecucion() }}</strong>
                      <span class="text-[11.5px] leading-tight text-slate-500">En ejecución</span>
                    </a>
                  </div>
                }
                @case ('TECNICO') {
                  <h2 class="mt-1 text-lg font-bold text-slate-900">Mis órdenes asignadas</h2>
                  <p class="mt-1 text-[13px] text-slate-500">
                    @if (misOrdenes().length) {
                      Tienes <strong class="text-slate-900">{{ misOrdenes().length }}</strong> {{ misOrdenes().length === 1 ? 'orden activa' : 'órdenes activas' }}.
                    } @else {
                      No tienes órdenes activas en este momento.
                    }
                  </p>
                  <a routerLink="/mantenimientos" [queryParams]="{ mias: 1 }" class="btn btn-primary btn-sm mt-4">
                    <app-icon nombre="llave" [tamano]="14" /> Ver mis órdenes
                  </a>
                }
                @default {
                  <h2 class="mt-1 text-lg font-bold text-slate-900">Mis incidencias</h2>
                  <p class="mt-1 text-[13px] text-slate-500">
                    {{ misIncidenciasActivas() }} activas · {{ misIncidencias().length - misIncidenciasActivas() }} resueltas o cerradas
                  </p>
                  <div class="mt-4 flex flex-wrap gap-2">
                    <a routerLink="/incidencias" [queryParams]="{ nueva: 1 }" class="btn btn-primary btn-sm"><app-icon nombre="mas" [tamano]="14" /> Reportar</a>
                    <a routerLink="/incidencias" [queryParams]="{ mias: 1 }" class="btn btn-secondary btn-sm">Ver todas</a>
                  </div>
                }
              }
            </div>
          </div>

          <div class="min-w-0 p-2">
            @let lista = listaPersonal();
            @if (lista.length) {
              <ul class="divide-y divide-slate-100">
                @for (item of lista; track item.clave) {
                  <li>
                    <a [routerLink]="item.ruta" [queryParams]="item.params" class="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-50">
                      <span class="code shrink-0">{{ item.codigo }}</span>
                      <span class="min-w-0 flex-1">
                        <span class="block truncate font-semibold text-slate-900">{{ item.titulo }}</span>
                        <span class="block truncate text-xs text-slate-500">{{ item.detalle }}</span>
                      </span>
                      @if (item.accion) {
                        <span class="hidden text-xs font-semibold text-indigo-600 sm:inline">{{ item.accion }} →</span>
                      }
                      <app-estado-badge [estado]="item.estado" [pequeno]="true" />
                    </a>
                  </li>
                }
              </ul>
            } @else {
              <app-empty-state icono="check" [titulo]="vacioPersonal()" [compacto]="true" />
            }
          </div>
        </div>
      </section>
      <section class="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div class="flex min-w-0 flex-col gap-4">
          <!-- Incidencias prioritarias -->
          <article class="card overflow-hidden">
            <header class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <h2 class="flex items-center gap-2.5 text-[15px] font-bold text-slate-900">
                <app-icon nombre="triangulo" class="text-red-500" />
                Incidencias prioritarias en curso
                <span class="badge badge-sm bg-slate-100 text-slate-600 ring-slate-200">{{ incidenciasActivas().length }} activas</span>
              </h2>
              <a routerLink="/incidencias" class="inline-flex items-center gap-1 text-[13px] font-semibold text-indigo-600 hover:text-indigo-700">
                Ver todas <app-icon nombre="flecha" [tamano]="14" />
              </a>
            </header>

            @if (prioritarias().length) {
              <div class="relative overflow-x-auto">
                <table class="w-full border-separate border-spacing-0 text-[13.5px]">
                  <thead>
                    <tr>
                      <th class="th">ID / Incidencia</th>
                      <th class="th">Activo afectado</th>
                      <th class="th">Responsable</th>
                      <th class="th">Estado</th>
                      <th class="th text-right"><span class="sr-only">Acción</span></th>
                    </tr>
                  </thead>
                  <tbody class="[&>tr:last-child>td]:border-b-0">
                    @for (inc of prioritarias(); track inc.id) {
                      <tr class="cursor-pointer transition-colors hover:bg-slate-50/80" (click)="verIncidencia(inc)">
                        <td class="td">
                          <span class="code">{{ codigo('INC', inc.id) }}</span>
                          <span class="mt-1.5 block font-semibold text-slate-900">{{ inc.titulo }}</span>
                          <span class="block text-[12.5px] text-slate-500">Reportó {{ inc.usuario?.nombre || '—' }}</span>
                        </td>
                        <td class="td">
                          <span class="flex items-center gap-2 font-semibold text-slate-900">
                            <span class="size-1.5 shrink-0 rounded-full" [class]="tono(meta(inc.infraestructura.estado).tono).dot"></span>
                            {{ inc.infraestructura.nombre || '—' }}
                          </span>
                          <span class="block text-[12.5px] text-slate-500">{{ inc.infraestructura.ubicacion }}</span>
                        </td>
                        <td class="td">
                          @if (responsable(inc); as tec) {
                            <span class="flex items-center gap-2 whitespace-nowrap">
                              <span class="grid size-6 place-items-center rounded-full text-[9.5px] font-bold ring-1 ring-inset" [class]="tono(tonoAvatar(tec.nombre + tec.apellido)).tile">
                                {{ iniciales(tec.nombre + ' ' + tec.apellido) }}
                              </span>
                              {{ tec.nombre }} {{ tec.apellido.charAt(0) }}.
                            </span>
                          } @else {
                            <span class="badge badge-sm bg-amber-50 text-amber-700 ring-amber-200">Sin asignar</span>
                          }
                        </td>
                        <td class="td"><app-estado-badge [estado]="inc.estado" /></td>
                        <td class="td text-right"><span class="btn btn-secondary btn-sm">Ver</span></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <app-empty-state icono="check" titulo="No hay incidencias activas" mensaje="Toda la infraestructura reportada está resuelta o cerrada." />
            }
          </article>

          <!-- Distribución -->
          <article class="card">
            <header class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <h2 class="flex items-center gap-2.5 text-[15px] font-bold text-slate-900">
                <app-icon nombre="grafico" class="text-slate-400" />
                Incidencias por categoría de activo
              </h2>
              <span class="text-xs text-slate-500">{{ incidencias().length }} registradas</span>
            </header>
            <div class="p-5">
              @if (incidencias().length) {
                <div class="flex h-2 gap-0.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label="Distribución por estado">
                  @for (e of desgloseTotal(); track e.valor) {
                    <span [class]="tono(e.tono).dot" [style.flex-grow]="e.cantidad" [title]="e.etiqueta + ': ' + e.cantidad"></span>
                  }
                </div>
                <div class="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500">
                  @for (e of desgloseTotal(); track e.valor) {
                    <a
                      routerLink="/incidencias"
                      [queryParams]="{ estado: e.valor }"
                      class="-mx-1.5 flex items-center gap-1.5 rounded-md px-1.5 py-0.5 transition hover:bg-slate-100 hover:text-slate-700"
                      [title]="'Ver incidencias: ' + e.etiqueta"
                    >
                      <span class="size-1.5 rounded-full" [class]="tono(e.tono).dot"></span>{{ e.etiqueta }}
                      <strong class="font-semibold text-slate-900 tabular-nums">{{ e.cantidad }}</strong>
                    </a>
                  }
                </div>

                <div class="relative mt-6 flex h-52 items-end gap-3 border-b border-slate-200 px-1 pt-6">
                  <div class="pointer-events-none absolute inset-x-0 top-6 bottom-0 flex flex-col justify-between" aria-hidden="true">
                    <span class="border-t border-dashed border-slate-100"></span>
                    <span class="border-t border-dashed border-slate-100"></span>
                    <span class="border-t border-dashed border-slate-100"></span>
                    <span></span>
                  </div>
                  @for (b of barrasCategoria(); track b.nombre) {
                    <div class="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                      <div
                        class="relative w-full max-w-14 rounded-t-md bg-gradient-to-b from-indigo-400 to-indigo-600 transition-all hover:brightness-110"
                        [style.height.%]="b.alto"
                        [title]="b.nombre + ': ' + b.total + ' incidencias (' + b.activas + ' activas)'"
                      >
                        <span class="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-700 tabular-nums">{{ b.total }}</span>
                      </div>
                    </div>
                  }
                </div>
                <div class="flex gap-3 px-1 pt-2">
                  @for (b of barrasCategoria(); track b.nombre) {
                    <span class="min-w-0 flex-1 truncate text-center text-[11.5px] text-slate-500" [title]="b.nombre">{{ b.nombre }}</span>
                  }
                </div>
              } @else {
                <app-empty-state icono="grafico" titulo="Sin datos todavía" mensaje="Las gráficas aparecerán cuando se reporten incidencias." [compacto]="true" />
              }
            </div>
          </article>
        </div>

        <div class="flex min-w-0 flex-col gap-4">
          <!-- Estado de activos -->
          <article class="card overflow-hidden">
            <header class="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <h2 class="text-[15px] font-bold text-slate-900">Estado de activos</h2>
              <span class="badge badge-sm bg-emerald-50 text-emerald-700 ring-emerald-200">{{ infraestructuras().length }} monitoreados</span>
            </header>
            @if (activosDestacados().length) {
              <ul class="divide-y divide-slate-100">
                @for (a of activosDestacados(); track a.infra.id) {
                  <li class="flex items-center gap-3 px-5 py-3">
                    <div class="min-w-0 flex-1">
                      <p class="truncate font-semibold text-slate-900">{{ a.infra.nombre }}</p>
                      <p class="truncate text-[12.5px] text-slate-500">
                        {{ a.infra.categoria.nombre || 'Sin categoría' }}
                        @if (a.abiertas) {
                          · <span class="text-red-600">{{ a.abiertas }} incid. {{ a.abiertas === 1 ? 'abierta' : 'abiertas' }}</span>
                        }
                      </p>
                    </div>
                    <app-estado-badge [estado]="a.infra.estado" [pequeno]="true" />
                  </li>
                }
              </ul>
              <footer class="border-t border-slate-200 py-3 text-center">
                <a routerLink="/infraestructura" class="inline-flex items-center gap-1 text-[13px] font-semibold text-indigo-600 hover:text-indigo-700">
                  Ver inventario completo <app-icon nombre="flecha" [tamano]="14" />
                </a>
              </footer>
            } @else {
              <app-empty-state icono="server" titulo="Sin activos" mensaje="Registra infraestructura para monitorearla." [compacto]="true" />
            }
          </article>

          <!-- Bitácora -->
          <article class="card">
            <header class="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <h2 class="text-[15px] font-bold text-slate-900">Bitácora reciente</h2>
              <span class="eyebrow text-[10px] text-slate-400">Live feed</span>
            </header>
            <div class="p-5">
              @if (bitacora().length) {
                <ol class="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-slate-200">
                  @for (ev of bitacora(); track ev.clave) {
                    <li class="relative flex gap-3">
                      <span class="relative z-10 mt-0.5 grid size-[15px] shrink-0 place-items-center rounded-full bg-superficie ring-1 ring-slate-200">
                        <span class="size-[7px] rounded-full" [class]="tono(ev.tono).dot"></span>
                      </span>
                      <div class="min-w-0 text-[13px] leading-relaxed text-slate-600">
                        <p class="text-[11.5px] text-slate-400">{{ hace(ev.fecha) }}</p>
                        @if (ev.tipo === 'estado') {
                          <strong class="font-semibold text-slate-900">{{ ev.autor }}</strong> cambió
                          <a class="font-mono text-[12px] font-semibold text-indigo-600 hover:underline" [routerLink]="['/incidencias']" [queryParams]="{ ver: ev.incidenciaId }">{{ codigo('INC', ev.incidenciaId) }}</a>
                          a <strong class="font-semibold text-slate-900">{{ meta(ev.nuevo).etiqueta }}</strong>
                        } @else {
                          <strong class="font-semibold text-slate-900">{{ ev.autor }}</strong> comentó en
                          <a class="font-mono text-[12px] font-semibold text-indigo-600 hover:underline" [routerLink]="['/incidencias']" [queryParams]="{ ver: ev.incidenciaId }">{{ codigo('INC', ev.incidenciaId) }}</a>:
                          <span class="text-slate-500">"{{ ev.texto }}"</span>
                        }
                      </div>
                    </li>
                  }
                </ol>
              } @else {
                <app-empty-state icono="historial" titulo="Sin eventos" mensaje="Los cambios de estado y comentarios aparecerán aquí." [compacto]="true" />
              }
            </div>
          </article>
        </div>
      </section>
    }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly cache = inject(CacheHttpService);
  private readonly router = inject(Router);
  private readonly incidenciaService = inject(IncidenciaService);
  private readonly infraestructuraService = inject(InfraestructuraService);
  private readonly mantenimientoService = inject(MantenimientoService);
  private readonly historialService = inject(HistorialEstadoService);
  private readonly comentarioService = inject(ComentarioIncidenciaService);
  private readonly materialService = inject(MaterialUsadoService);

  readonly codigo = codigo;

  /* ---------- Panel personal por rol ---------- */
  readonly rolActual = computed(() => this.auth.rol() ?? 'USER');
  readonly rolEtiqueta = computed(
    () => ({ ADMIN: 'Administrador', TECNICO: 'Técnico', USER: 'Usuario' })[this.rolActual()] ?? 'Usuario',
  );

  readonly misIncidencias = computed(() => {
    const id = this.auth.usuario()?.id;
    return this.incidencias()
      .filter((i) => i.usuario?.id != null && i.usuario.id === id)
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  });
  readonly misIncidenciasActivas = computed(() => this.misIncidencias().filter((i) => incidenciaActiva(i.estado)).length);

  /** Órdenes activas del técnico vinculado por correo con el usuario actual. */
  readonly misOrdenes = computed(() => {
    const correo = this.auth.usuario()?.correo?.toLowerCase();
    return this.mantenimientos()
      .filter((m) => mantenimientoActivo(m.estado) && !!correo && m.tecnico?.correo?.toLowerCase() === correo)
      .sort((a, b) => (aFecha(a.fechaInicio)?.getTime() ?? 0) - (aFecha(b.fechaInicio)?.getTime() ?? 0));
  });

  readonly sinAsignar = computed(() => this.incidenciasActivas().filter((i) => !this.responsable(i)));

  readonly listaPersonal = computed(() => {
    switch (this.rolActual()) {
      case 'ADMIN':
        return this.sinAsignar().slice(0, 4).map((i) => ({
          clave: 'i' + i.id,
          codigo: codigo('INC', i.id),
          titulo: i.titulo,
          detalle: `${i.infraestructura?.nombre ?? '—'} · sin técnico asignado`,
          estado: i.estado,
          ruta: '/mantenimientos',
          params: { nuevo: i.id },
          accion: 'Programar',
        }));
      case 'TECNICO':
        return this.misOrdenes().slice(0, 4).map((m) => ({
          clave: 'm' + m.id,
          codigo: codigo('MNT', m.id),
          titulo: m.descripcion,
          detalle: `${codigo('INC', m.incidencia?.id)} · ${m.incidencia?.infraestructura?.nombre ?? ''}`,
          estado: m.estado,
          ruta: '/mantenimientos',
          params: { ver: m.id },
          accion: '',
        }));
      default:
        return this.misIncidencias().slice(0, 4).map((i) => ({
          clave: 'i' + i.id,
          codigo: codigo('INC', i.id),
          titulo: i.titulo,
          detalle: `${i.infraestructura?.nombre ?? '—'} · ${this.responsable(i) ? 'atendida por ' + this.responsable(i)!.nombre : 'en espera de técnico'}`,
          estado: i.estado,
          ruta: '/incidencias',
          params: { ver: i.id },
          accion: '',
        }));
    }
  });

  readonly vacioPersonal = computed(() =>
    ({
      ADMIN: 'Todas las incidencias activas tienen técnico asignado',
      TECNICO: 'No tienes órdenes de mantenimiento activas',
      USER: 'Aún no has reportado incidencias',
    })[this.rolActual()] ?? '',
  );
  readonly tono = tono;
  readonly iniciales = iniciales;
  readonly tonoAvatar = tonoAvatar;
  readonly meta = metaEstado;
  readonly hace = haceCuanto;

  readonly cargando = signal(true);
  readonly actualizado = signal('');
  readonly incidencias = signal<Incidencia[]>([]);
  readonly infraestructuras = signal<Infraestructura[]>([]);
  readonly mantenimientos = signal<Mantenimiento[]>([]);
  readonly historial = signal<HistorialEstado[]>([]);
  readonly comentarios = signal<ComentarioIncidencia[]>([]);
  readonly materiales = signal<MaterialUsado[]>([]);

  readonly saludo = computed(() => {
    const h = new Date().getHours();
    const momento = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    const nombre = this.auth.usuario()?.nombre?.split(' ')[0];
    return nombre ? `${momento}, ${nombre}` : 'Centro de Mando Operativo';
  });

  readonly incidenciasActivas = computed(() =>
    this.incidencias().filter((i) => incidenciaActiva(i.estado)),
  );

  readonly activosCriticos = computed(
    () => this.infraestructuras().filter((i) => (i.estado || '').toUpperCase() === 'CRITICO').length,
  );

  readonly disponibilidad = computed(() => {
    const total = this.infraestructuras().length;
    if (!total) {
      return '0';
    }
    const ok = this.infraestructuras().filter((i) => (i.estado || '').toUpperCase() === 'ACTIVO').length;
    return ((ok / total) * 100).toFixed(1).replace('.0', '');
  });

  private desglose(lista: Incidencia[]) {
    return ESTADOS_INCIDENCIA.map((e) => ({
      ...e,
      cantidad: lista.filter((i) => (i.estado || '').toUpperCase() === e.valor).length,
    })).filter((e) => e.cantidad > 0);
  }

  readonly desgloseActivas = computed(() => this.desglose(this.incidenciasActivas()));
  readonly desgloseTotal = computed(() => this.desglose(this.incidencias()));

  readonly mantenimientosActivos = computed(() =>
    this.mantenimientos().filter((m) => mantenimientoActivo(m.estado)),
  );

  readonly enEjecucion = computed(
    () =>
      this.mantenimientos().filter((m) =>
        ['EN_EJECUCION', 'EN_PROGRESO'].includes((m.estado || '').toUpperCase()),
      ).length,
  );

  readonly programados = computed(
    () => this.mantenimientos().filter((m) => (m.estado || '').toUpperCase() === 'PROGRAMADO').length,
  );

  private readonly duraciones = computed(() =>
    this.mantenimientos()
      .filter((m) => (m.estado || '').toUpperCase() === 'COMPLETADO')
      .map((m) => horasEntre(m.fechaInicio, m.fechaFin))
      .filter((h): h is number => h != null && h >= 0),
  );

  readonly completadosConFecha = computed(() => this.duraciones().length);

  readonly tiempoMedio = computed(() => {
    const d = this.duraciones();
    return d.length ? formatoDuracion(d.reduce((a, b) => a + b, 0) / d.length) : '—';
  });

  readonly costoTotal = computed(() =>
    formatoMoneda(
      this.materiales().reduce((t, m) => t + (m.cantidad || 0) * Number(m.costoUnitario ?? 0), 0),
    ),
  );

  /** Técnico del mantenimiento más reciente asociado a cada incidencia. */
  private readonly responsables = computed(() => {
    const mapa = new Map<number, Mantenimiento>();
    for (const m of this.mantenimientos()) {
      const id = m.incidencia?.id;
      if (id == null) {
        continue;
      }
      const previo = mapa.get(id);
      if (!previo || (m.id ?? 0) > (previo.id ?? 0)) {
        mapa.set(id, m);
      }
    }
    return mapa;
  });

  responsable(inc: Incidencia): Tecnico | null {
    return inc.id != null ? (this.responsables().get(inc.id)?.tecnico ?? null) : null;
  }

  readonly prioritarias = computed(() =>
    [...this.incidenciasActivas()]
      .sort((a, b) => {
        const infra =
          (PESO_INFRA[(a.infraestructura?.estado || '').toUpperCase()] ?? 9) -
          (PESO_INFRA[(b.infraestructura?.estado || '').toUpperCase()] ?? 9);
        if (infra !== 0) {
          return infra;
        }
        const estado =
          (PESO_ESTADO[(a.estado || '').toUpperCase()] ?? 9) -
          (PESO_ESTADO[(b.estado || '').toUpperCase()] ?? 9);
        return estado !== 0 ? estado : (b.id ?? 0) - (a.id ?? 0);
      })
      .slice(0, 6),
  );

  readonly activosDestacados = computed(() => {
    const abiertas = new Map<number, number>();
    for (const i of this.incidenciasActivas()) {
      const id = i.infraestructura?.id;
      if (id != null) {
        abiertas.set(id, (abiertas.get(id) ?? 0) + 1);
      }
    }
    return this.infraestructuras()
      .map((infra) => ({ infra, abiertas: abiertas.get(infra.id ?? -1) ?? 0 }))
      .sort(
        (a, b) =>
          (PESO_INFRA[(a.infra.estado || '').toUpperCase()] ?? 9) -
            (PESO_INFRA[(b.infra.estado || '').toUpperCase()] ?? 9) || b.abiertas - a.abiertas,
      )
      .slice(0, 6);
  });

  readonly barrasCategoria = computed(() => {
    const conteo = new Map<string, { total: number; activas: number }>();
    for (const i of this.incidencias()) {
      const nombre = i.infraestructura?.categoria?.nombre || 'Sin categoría';
      const actual = conteo.get(nombre) ?? { total: 0, activas: 0 };
      actual.total++;
      if (incidenciaActiva(i.estado)) {
        actual.activas++;
      }
      conteo.set(nombre, actual);
    }
    const max = Math.max(1, ...[...conteo.values()].map((v) => v.total));
    return [...conteo.entries()]
      .map(([nombre, v]) => ({ nombre, ...v, alto: Math.max(4, Math.round((v.total / max) * 100)) }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);
  });

  readonly bitacora = computed<Evento[]>(() => {
    const eventos: Evento[] = [
      ...this.historial().map((h) => ({
        clave: `h${h.id}`,
        fecha: h.fechaCambio,
        tono: metaEstado(h.estadoNuevo).tono,
        tipo: 'estado' as const,
        autor: h.usuarioQueCambio?.nombre || 'Sistema',
        incidenciaId: h.incidencia?.id,
        anterior: h.estadoAnterior,
        nuevo: h.estadoNuevo,
      })),
      ...this.comentarios().map((c) => ({
        clave: `c${c.id}`,
        fecha: c.fechaCreacion,
        tono: 'gris' as Tono,
        tipo: 'comentario' as const,
        autor: c.autor?.nombre || 'Usuario',
        incidenciaId: c.incidencia?.id,
        texto: c.contenidoTexto.length > 70 ? c.contenidoTexto.slice(0, 70) + '…' : c.contenidoTexto,
      })),
    ];
    return eventos
      .sort((a, b) => (aFecha(b.fecha)?.getTime() ?? 0) - (aFecha(a.fecha)?.getTime() ?? 0))
      .slice(0, 7);
  });

  /** true si alguna de las consultas del panel falló en la última carga. */
  readonly errorCarga = signal(false);

  ngOnInit(): void {
    this.cargar();
  }

  verIncidencia(inc: Incidencia): void {
    this.router.navigate(['/incidencias'], { queryParams: { ver: inc.id } });
  }

  /** `forzar` (botón Actualizar) ignora la caché y consulta al servidor. */
  cargar(forzar = false): void {
    if (forzar) {
      this.cache.limpiar();
    }
    this.cargando.set(true);
    this.errorCarga.set(false);
    // Si una consulta falla, el resto del panel se muestra igual y se avisa con un banner.
    const vacio = catchError(() => {
      this.errorCarga.set(true);
      return of([]);
    });
    forkJoin({
      incidencias: this.incidenciaService.listar().pipe(vacio),
      infraestructuras: this.infraestructuraService.listar().pipe(vacio),
      mantenimientos: this.mantenimientoService.listar().pipe(vacio),
      historial: this.historialService.listar().pipe(vacio),
      comentarios: this.comentarioService.listar().pipe(vacio),
      materiales: this.materialService.listar().pipe(vacio),
    }).subscribe((d) => {
      this.incidencias.set(d.incidencias as Incidencia[]);
      this.infraestructuras.set(d.infraestructuras as Infraestructura[]);
      this.mantenimientos.set(d.mantenimientos as Mantenimiento[]);
      this.historial.set(d.historial as HistorialEstado[]);
      this.comentarios.set(d.comentarios as ComentarioIncidencia[]);
      this.materiales.set(d.materiales as MaterialUsado[]);
      this.actualizado.set(new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }));
      this.cargando.set(false);
    });
  }
}
