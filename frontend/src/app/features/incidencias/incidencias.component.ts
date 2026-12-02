import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of, switchMap } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, tap } from 'rxjs/operators';
import { ComentarioIncidencia } from '../../core/models/comentario-incidencia.model';
import { HistorialEstado } from '../../core/models/historial-estado.model';
import { Incidencia } from '../../core/models/incidencia.model';
import { Infraestructura } from '../../core/models/infraestructura.model';
import { Mantenimiento } from '../../core/models/mantenimiento.model';
import { Tecnico } from '../../core/models/tecnico.model';
import { FiltrosIncidencia } from '../../core/models/pagina.model';
import { Usuario } from '../../core/models/usuario.model';
import { AuthService } from '../../core/services/auth.service';
import { ComentarioIncidenciaService } from '../../core/services/comentario-incidencia.service';
import { ContadoresService } from '../../core/services/contadores.service';
import { HistorialEstadoService } from '../../core/services/historial-estado.service';
import { IncidenciaService } from '../../core/services/incidencia.service';
import { InfraestructuraService } from '../../core/services/infraestructura.service';
import { MantenimientoService } from '../../core/services/mantenimiento.service';
import { TecnicoService } from '../../core/services/tecnico.service';
import { ToastService } from '../../core/services/toast.service';
import {
  ESTADOS_INCIDENCIA,
  codigo,
  incidenciaActiva,
  iniciales,
  mantenimientoActivo,
  metaEstado,
  tono,
  tonoAvatar,
} from '../../core/util/constantes';
import { aApiDatetime, aFecha, aInputDatetime, ahoraLocalIso, haceCuanto } from '../../core/util/fechas';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { DrawerComponent, TITULO_SECCION } from '../../shared/components/drawer/drawer.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { EstadoBadgeComponent } from '../../shared/components/estado-badge/estado-badge.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { MedidorComponent } from '../../shared/components/graficos/medidor.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ModalComponent, PIE_MODAL } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PaginadorComponent, PaginadorServidor } from '../../shared/components/paginador/paginador.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

type Pestana = 'TODAS' | 'ACTIVAS' | string;

@Component({
  selector: 'app-incidencias',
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
  ],
  template: `
    <app-page-header
      seccion="Operaciones"
      titulo="Gestión de Incidencias"
      subtitulo="Registra, prioriza y da seguimiento a los fallos que afectan a la infraestructura."
    >
      <button type="button" class="btn btn-primary" (click)="abrirCrear()">
        <app-icon nombre="mas" [tamano]="16" /> Reportar incidencia
      </button>
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      <section class="escalonar mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <app-kpi-card etiqueta="Incidencias activas" [valor]="activas().length" icono="alerta" tono="rojo">
          <ng-container pie><span>de {{ incidencias().length }} registradas</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Sin técnico asignado" [valor]="sinAsignar()" icono="usuario" tono="ambar">
          <ng-container pie><span>Activas sin mantenimiento</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="En progreso" [valor]="contar('EN_PROGRESO')" icono="actividad" tono="azul">
          <ng-container pie><span>{{ contar('PENDIENTE') }} {{ contar('PENDIENTE') === 1 ? 'pendiente' : 'pendientes' }} de validación</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Resueltas" [valor]="contar('RESUELTA') + contar('CERRADA')" icono="check" tono="verde">
          <div grafico class="flex h-full items-center justify-end">
            <app-medidor [valor]="+tasaResolucion()" etiqueta="Tasa de resolución" leyenda="resueltas" color="var(--color-emerald-500)" [tamano]="46" />
          </div>
          <ng-container pie><span>Resueltas o cerradas de {{ incidencias().length }}</span></ng-container>
        </app-kpi-card>
      </section>

      <section class="card overflow-hidden">
        <div class="border-b border-slate-300/40 p-4">
          <div class="tabs" role="tablist" aria-label="Filtrar por estado">
            @for (t of pestanas(); track t.valor) {
              <button type="button" role="tab" class="tab" [attr.aria-selected]="pestana() === t.valor" (click)="cambiarPestana(t.valor)">
                {{ t.etiqueta }} <span class="tab-count">{{ t.cantidad }}</span>
              </button>
            }
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2.5 border-b border-slate-300/40 p-4">
          <div class="tabs" role="tablist" aria-label="Alcance">
            <button type="button" role="tab" class="tab" [attr.aria-selected]="!soloMias()" (click)="soloMias.set(false); pag.reiniciar()">
              <app-icon nombre="usuarios" [tamano]="15" /> Todas
            </button>
            <button type="button" role="tab" class="tab" [attr.aria-selected]="soloMias()" (click)="soloMias.set(true); pag.reiniciar()">
              <app-icon nombre="usuario" [tamano]="15" /> Reportadas por mí
            </button>
          </div>
          <label class="relative min-w-52 flex-1 sm:max-w-sm">
            <app-icon nombre="buscar" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              class="input pl-9"
              placeholder="Buscar por código, título, activo o reportante…"
              aria-label="Buscar incidencias"
              [value]="filtro()"
              (input)="filtro.set($any($event.target).value); pag.reiniciar()"
            />
          </label>
          <select class="input w-auto min-w-44 flex-1 sm:flex-none" aria-label="Filtrar por categoría" [value]="filtroCategoria()" (change)="filtroCategoria.set($any($event.target).value); pag.reiniciar()">
            <option value="">Categoría: todas</option>
            @for (c of categorias(); track c.id) {
              <option [value]="c.id" [selected]="filtroCategoria() === '' + c.id">{{ c.nombre }}</option>
            }
          </select>
          <select class="input w-auto min-w-44 flex-1 sm:flex-none" aria-label="Filtrar por asignación" [value]="filtroAsignacion()" (change)="filtroAsignacion.set($any($event.target).value); pag.reiniciar()">
            <option value="">Asignación: todas</option>
            <option value="con">Con técnico</option>
            <option value="sin">Sin técnico</option>
          </select>
          @if (hayFiltros()) {
            <button type="button" class="btn btn-ghost btn-sm" (click)="limpiarFiltros()">
              <app-icon nombre="cerrar" [tamano]="14" /> Limpiar
            </button>
          }
        </div>

        @if (pagina().length) {
          <div class="relative overflow-x-auto transition-opacity" [class.opacity-50]="cargandoTabla()" [attr.aria-busy]="cargandoTabla()">
            <table class="w-full border-separate border-spacing-0 text-[13.5px]">
              <thead>
                <tr>
                  <th class="th">ID</th>
                  <th class="th">Incidencia</th>
                  <th class="th">Activo afectado</th>
                  <th class="th">Responsable</th>
                  <th class="th">Estado</th>
                  <th class="th text-right">Acciones</th>
                </tr>
              </thead>
              <tbody class="[&>tr:last-child>td]:border-b-0">
                @for (inc of pagina(); track inc.id) {
                  <tr class="cursor-pointer" (click)="abrirDetalle(inc)">
                    <td class="td"><span class="code">{{ codigo('INC', inc.id) }}</span></td>
                    <td class="td max-w-[360px]" [title]="inc.descripcion">
                      <span class="block font-semibold text-slate-900">{{ inc.titulo }}</span>
                      <span class="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-slate-500">
                        <span class="grid size-[18px] place-items-center rounded-full text-[8px] font-bold ring-1 ring-inset" [class]="tono(tonoAvatar(inc.usuario?.nombre)).tile">{{ iniciales(inc.usuario?.nombre) }}</span>
                        Reportó {{ inc.usuario?.nombre || '—' }}
                      </span>
                    </td>
                    <td class="td">
                      <span class="flex items-center gap-2 font-semibold text-slate-900">
                        <span class="size-1.5 shrink-0 rounded-full" [class]="tono(meta(inc.infraestructura.estado).tono).dot" [title]="meta(inc.infraestructura.estado).etiqueta"></span>
                        {{ inc.infraestructura.nombre || '—' }}
                      </span>
                      <span class="block text-[12.5px] text-slate-500">{{ inc.infraestructura.categoria.nombre }} · {{ inc.infraestructura.ubicacion }}</span>
                    </td>
                    <td class="td whitespace-nowrap">
                      @if (responsable(inc); as m) {
                        {{ m.tecnico.nombre }} {{ m.tecnico.apellido }}
                      } @else if (activa(inc) && auth.esAdmin()) {
                        <button type="button" class="badge badge-sm cursor-pointer bg-amber-50 text-amber-700 ring-amber-200 hover:bg-amber-100" title="Asignar un técnico a esta incidencia" (click)="$event.stopPropagation(); abrirAsignar(inc)">
                          <app-icon nombre="mas" [tamano]="12" /> Asignar técnico
                        </button>
                      } @else if (activa(inc)) {
                        <span class="badge badge-sm bg-amber-50 text-amber-700 ring-amber-200">Sin asignar</span>
                      } @else {
                        <span class="text-slate-300">—</span>
                      }
                    </td>
                    <td class="td"><app-estado-badge [estado]="inc.estado" /></td>
                    <td class="td text-right whitespace-nowrap" (click)="$event.stopPropagation()">
                      <div class="inline-flex gap-0.5">
                        <button type="button" class="btn-icon" title="Ver detalle" (click)="abrirDetalle(inc)"><app-icon nombre="ver" [tamano]="16" /></button>
                        @if (puedeEditar(inc)) {
                          <button type="button" class="btn-icon" title="Editar" (click)="abrirEditar(inc)"><app-icon nombre="editar" [tamano]="16" /></button>
                        }
                        @if (auth.esAdmin()) {
                          <button type="button" class="btn-icon btn-icon-danger" title="Eliminar" (click)="pedirEliminar(inc)"><app-icon nombre="eliminar" [tamano]="16" /></button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-paginador [paginador]="pag" entidad="incidencias" [tamanos]="tamanos" [cargando]="cargandoTabla()" />
        } @else if (cargandoTabla()) {
          <div class="flex items-center justify-center gap-2 py-14 text-[13px] text-slate-500">
            <span class="spinner text-indigo-600"></span> Consultando incidencias…
          </div>
        } @else {
          <app-empty-state
            icono="buscar"
            [titulo]="incidencias().length ? 'Sin coincidencias' : 'Aún no hay incidencias'"
            [mensaje]="incidencias().length ? 'Prueba con otros términos o limpia los filtros.' : 'Cuando se reporte un fallo aparecerá en esta lista.'"
          >
            @if (hayFiltros()) {
              <button type="button" class="btn btn-secondary btn-sm mt-2" (click)="limpiarFiltros()">Limpiar filtros</button>
            } @else if (!incidencias().length) {
              <button type="button" class="btn btn-primary btn-sm mt-2" (click)="abrirCrear()">Reportar la primera</button>
            }
          </app-empty-state>
        }
      </section>
    }

    <!-- ============ Formulario ============ -->
    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar incidencia' : 'Reportar incidencia'"
      [codigo]="editando() ? codigo('INC', editando()!.id) : ''"
      [subtitulo]="editando() ? 'Actualiza los datos del incidente.' : 'Describe el fallo y el activo afectado para que el equipo técnico pueda atenderlo.'"
      icono="alerta"
      tono="rojo"
      tamano="lg"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="divide-y divide-slate-200 [&>section]:py-5 [&>section:first-child]:pt-0">
          <section>
            <h3 class="section-title"><app-icon nombre="info" [tamano]="15" class="text-indigo-600" /> Información del incidente</h3>
            <label class="field-label" for="titulo">Título <span class="req">*</span>
              <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ formulario.controls.titulo.value.length }}/150</span>
            </label>
            <input id="titulo" class="input" formControlName="titulo" maxlength="150" placeholder="Ej. Caída de réplica primaria del clúster de base de datos" />
            @if (invalido('titulo')) {
              <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> El título es obligatorio.</p>
            }

            <label class="field-label mt-4" for="descripcion">Descripción detallada <span class="req">*</span>
              <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ formulario.controls.descripcion.value.length }}/1000</span>
            </label>
            <textarea id="descripcion" class="input" rows="4" formControlName="descripcion" maxlength="1000" placeholder="Síntomas observados, mensajes de error, desde cuándo ocurre…"></textarea>
            @if (invalido('descripcion')) {
              <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> La descripción es obligatoria.</p>
            }
          </section>

          <section>
            <h3 class="section-title"><app-icon nombre="server" [tamano]="15" class="text-indigo-600" /> Activo afectado</h3>
            <label class="field-label" for="infraestructura">Infraestructura <span class="req">*</span></label>
            <div class="relative">
              <app-icon nombre="server" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <select id="infraestructura" class="input pl-9" formControlName="infraestructuraId">
                <option [ngValue]="null" disabled>Selecciona el activo afectado…</option>
                @for (grupo of infraPorCategoria(); track grupo.categoria) {
                  <optgroup [label]="grupo.categoria">
                    @for (infra of grupo.items; track infra.id) {
                      <option [ngValue]="infra.id">{{ infra.nombre }} — {{ infra.ubicacion }}</option>
                    }
                  </optgroup>
                }
              </select>
            </div>
            @if (invalido('infraestructuraId')) {
              <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Selecciona el activo afectado.</p>
            }
            @if (!infraestructuras().length) {
              <p class="hint-text">No hay activos registrados. Un administrador debe crearlos en Infraestructura.</p>
            }
            @if (infraSeleccionada(); as infra) {
              <div class="mt-3 flex items-start gap-3 rounded-xl bg-slate-500/5 p-3.5 ring-1 ring-slate-300/50">
                <app-icon nombre="info" [tamano]="16" class="mt-0.5 text-slate-400" />
                <div class="min-w-0">
                  <p class="font-semibold text-slate-900">{{ infra.nombre }}</p>
                  <div class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span class="flex items-center gap-1"><app-icon nombre="capas" [tamano]="13" />{{ infra.categoria.nombre }}</span>
                    <span class="flex items-center gap-1"><app-icon nombre="ubicacion" [tamano]="13" />{{ infra.ubicacion }}</span>
                    <app-estado-badge [estado]="infra.estado" [pequeno]="true" />
                  </div>
                </div>
              </div>
            }
          </section>

          @if (editando()) {
            <section>
              <h3 class="section-title">
                <app-icon nombre="actividad" [tamano]="15" class="text-indigo-600" /> Estado
                @if (!auth.esGestor()) {
                  <span class="ml-auto font-medium tracking-normal normal-case">Solo técnicos o administradores pueden cambiarlo</span>
                }
              </h3>
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                @for (e of estadosOpciones(); track e.valor) {
                  <label
                    class="relative flex flex-col gap-1 rounded-xl p-3 ring-1 transition"
                    [class]="formulario.controls.estado.value === e.valor ? tono(e.tono).selected : 'bg-slate-500/5 ring-slate-300/60 hover:ring-slate-400/70'"
                    [class.opacity-50]="!auth.esGestor()"
                  >
                    <input type="radio" class="sr-only" formControlName="estado" [value]="e.valor" />
                    <span class="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900"><span class="size-1.5 rounded-full" [class]="tono(e.tono).dot"></span>{{ e.etiqueta }}</span>
                    <span class="text-[11.5px] leading-snug text-slate-500">{{ e.descripcion }}</span>
                  </label>
                }
              </div>
              @if (cambiaEstado()) {
                <p class="hint-text flex items-center gap-1"><app-icon nombre="historial" [tamano]="13" /> El cambio quedará registrado en el historial de estados.</p>
              }
            </section>
          } @else {
            <section>
              <div class="flex items-start gap-3 rounded-xl bg-indigo-50 p-3.5 text-[13px] text-slate-600 ring-1 ring-indigo-100">
                <app-icon nombre="escudo" [tamano]="16" class="mt-0.5 text-indigo-600" />
                <p>Se registrará como <strong class="text-slate-900">Abierta</strong> y firmada por <strong class="text-slate-900">{{ auth.usuario()?.nombre || 'tu usuario' }}</strong> como reportante.</p>
              </div>
            </section>
          }
        </div>

        <footer [class]="pie">
          <small class="text-xs text-slate-500"><span class="req">*</span> Campos obligatorios</small>
          <div class="ml-auto flex gap-2">
            <button type="button" class="btn btn-secondary" (click)="cerrarModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="guardando()">
              @if (guardando()) {
                <span class="spinner"></span>
              }
              {{ editando() ? 'Guardar cambios' : 'Registrar incidencia' }}
            </button>
          </div>
        </footer>
      </form>
    </app-modal>

    <!-- ============ Detalle ============ -->
    <app-drawer
      [abierto]="!!detalle()"
      [titulo]="detalle()?.titulo ?? ''"
      [codigo]="codigo('INC', detalle()?.id)"
      icono="alerta"
      [tono]="meta(detalle()?.estado).tono"
      (cerrar)="cerrarDetalle()"
    >
      @if (detalle(); as inc) {
        <app-estado-badge cabecera [estado]="inc.estado" />
      }
      @if (detalle(); as inc) {
        <dl class="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          <div><dt class="eyebrow mb-1 text-slate-400">Activo afectado</dt><dd class="font-medium text-slate-900">{{ inc.infraestructura.nombre }}</dd></div>
          <div><dt class="eyebrow mb-1 text-slate-400">Estado del activo</dt><dd><app-estado-badge [estado]="inc.infraestructura.estado" [pequeno]="true" /></dd></div>
          <div><dt class="eyebrow mb-1 text-slate-400">Categoría</dt><dd class="font-medium text-slate-900">{{ inc.infraestructura.categoria.nombre || '—' }}</dd></div>
          <div><dt class="eyebrow mb-1 text-slate-400">Ubicación</dt><dd class="font-medium text-slate-900">{{ inc.infraestructura.ubicacion || '—' }}</dd></div>
          <div>
            <dt class="eyebrow mb-1 text-slate-400">Reportado por</dt>
            <dd class="flex items-center gap-2 font-medium text-slate-900">
              <span class="grid size-6 place-items-center rounded-full text-[9.5px] font-bold ring-1 ring-inset" [class]="tono(tonoAvatar(inc.usuario?.nombre)).tile">{{ iniciales(inc.usuario?.nombre) }}</span>
              {{ inc.usuario?.nombre || '—' }}
            </dd>
          </div>
          <div>
            <dt class="eyebrow mb-1 text-slate-400">Responsable técnico</dt>
            <dd class="font-medium text-slate-900">
              @if (responsable(inc); as m) {
                {{ m.tecnico.nombre }} {{ m.tecnico.apellido }}
                <span class="block text-xs font-normal text-slate-500">{{ m.tecnico.especialidad }}</span>
              } @else {
                <span class="badge badge-sm bg-amber-50 text-amber-700 ring-amber-200">Sin asignar</span>
              }
              @if (puedeAsignar(inc)) {
                <button type="button" class="btn btn-primary btn-sm mt-2" (click)="abrirAsignar(inc)">
                  <app-icon nombre="usuario" [tamano]="14" /> {{ responsable(inc) ? 'Asignar otro técnico' : 'Asignar técnico' }}
                </button>
              }
            </dd>
          </div>
        </dl>

        <h3 [class]="tsec"><app-icon nombre="info" [tamano]="16" class="text-slate-400" /> Descripción</h3>
        <p class="text-[13.5px] leading-relaxed whitespace-pre-wrap text-slate-600">{{ inc.descripcion }}</p>

        @if (auth.esGestor()) {
          <h3 [class]="tsec"><app-icon nombre="actividad" [tamano]="16" class="text-slate-400" /> Cambio rápido de estado</h3>
          <div class="flex gap-2">
            <select class="input" #nuevoEstado aria-label="Nuevo estado">
              <!-- [selected] por opción: un [value] en el select se aplica antes de que existan las opciones y deja "Abierta". -->
              @for (e of estados; track e.valor) {
                <option [value]="e.valor" [selected]="e.valor === (inc.estado || '').toUpperCase()">{{ e.etiqueta }}</option>
              }
            </select>
            <button type="button" class="btn btn-primary h-10" [disabled]="guardando()" (click)="cambiarEstadoRapido(inc, nuevoEstado.value)">Aplicar</button>
          </div>
        }

        <h3 [class]="tsec">
          <app-icon nombre="llave" [tamano]="16" class="text-slate-400" /> Mantenimientos
          <span class="badge badge-sm ml-auto bg-slate-100 text-slate-600 ring-slate-300/50">{{ mantenimientosDe(inc).length }}</span>
        </h3>
        <div class="space-y-2">
          @for (m of mantenimientosDe(inc); track m.id) {
            <a class="flex items-center gap-3 rounded-xl p-3 ring-1 ring-slate-300/50 transition hover:bg-slate-500/5 hover:ring-slate-300" [routerLink]="['/mantenimientos']" [queryParams]="{ ver: m.id }">
              <span class="grid size-9 shrink-0 place-items-center rounded-lg ring-1 ring-inset" [class]="tono(meta(m.estado).tono).tile"><app-icon nombre="llave" [tamano]="16" /></span>
              <span class="min-w-0 flex-1">
                <span class="block truncate font-semibold text-slate-900">{{ m.descripcion }}</span>
                <span class="block text-xs text-slate-500">{{ m.tecnico.nombre }} {{ m.tecnico.apellido }} · {{ codigo('MNT', m.id) }}</span>
              </span>
              <app-estado-badge [estado]="m.estado" [pequeno]="true" />
            </a>
          } @empty {
            <p class="text-[13px] text-slate-500">
              Ningún mantenimiento vinculado.
              @if (puedeAsignar(inc)) {
                <button type="button" class="font-semibold text-indigo-600 hover:underline" (click)="abrirAsignar(inc)">Asignar técnico</button>
              }
            </p>
          }
        </div>

        <h3 [class]="tsec">
          <app-icon nombre="historial" [tamano]="16" class="text-slate-400" /> Historial de estados
          <span class="badge badge-sm ml-auto bg-slate-100 text-slate-600 ring-slate-300/50">{{ historialDe(inc).length }}</span>
        </h3>
        @if (historialDe(inc).length) {
          <ol class="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-slate-200">
            @for (h of historialDe(inc); track h.id) {
              <li class="relative flex gap-3">
                <span class="relative z-10 mt-1 grid size-[15px] shrink-0 place-items-center rounded-full bg-superficie ring-1 ring-slate-300/50">
                  <span class="size-[7px] rounded-full" [class]="tono(meta(h.estadoNuevo).tono).dot"></span>
                </span>
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <app-estado-badge [estado]="h.estadoAnterior" [pequeno]="true" />
                    <app-icon nombre="flecha" [tamano]="12" class="text-slate-400" />
                    <app-estado-badge [estado]="h.estadoNuevo" [pequeno]="true" />
                  </div>
                  <p class="mt-1 text-xs text-slate-400">{{ h.usuarioQueCambio?.nombre || 'Sistema' }} · {{ fechaLarga(h.fechaCambio) }}</p>
                </div>
              </li>
            }
          </ol>
        } @else {
          <p class="text-[13px] text-slate-500">Sin cambios de estado registrados.</p>
        }

        <h3 [class]="tsec">
          <app-icon nombre="comentario" [tamano]="16" class="text-slate-400" /> Comentarios
          <span class="badge badge-sm ml-auto bg-slate-100 text-slate-600 ring-slate-300/50">{{ comentariosDe(inc).length }}</span>
        </h3>
        <div class="space-y-3.5">
          @for (c of comentariosDe(inc); track c.id) {
            <div class="flex gap-2.5">
              <span class="grid size-7 shrink-0 place-items-center rounded-full text-[10px] font-bold ring-1 ring-inset" [class]="tono(tonoAvatar(c.autor?.nombre)).tile">{{ iniciales(c.autor?.nombre) }}</span>
              <div class="min-w-0 flex-1 rounded-xl rounded-tl-sm bg-slate-500/5 px-3.5 py-2.5 ring-1 ring-slate-300/50">
                <div class="mb-1 flex items-center gap-2 text-xs text-slate-400">
                  <strong class="text-[12.5px] font-semibold text-slate-900">{{ c.autor?.nombre || 'Usuario' }}</strong>
                  <span>{{ hace(c.fechaCreacion) }}</span>
                  @if (auth.esAdmin()) {
                    <button type="button" class="btn-icon btn-icon-danger ml-auto size-6" title="Eliminar comentario" (click)="eliminarComentario(c)">
                      <app-icon nombre="eliminar" [tamano]="13" />
                    </button>
                  }
                </div>
                <p class="text-[13px] leading-relaxed break-words whitespace-pre-wrap text-slate-600">{{ c.contenidoTexto }}</p>
              </div>
            </div>
          } @empty {
            <p class="text-[13px] text-slate-500">Aún no hay comentarios. Usa este espacio para coordinar con el equipo.</p>
          }
        </div>

        <div class="mt-4 flex items-end gap-2">
          <textarea
            #caja
            class="input min-h-11"
            rows="2"
            maxlength="2000"
            placeholder="Escribe un comentario… (Ctrl+Enter para enviar)"
            aria-label="Nuevo comentario"
            (keydown.control.enter)="comentar(inc, caja)"
          ></textarea>
          <button type="button" class="btn btn-primary h-11" [disabled]="enviandoComentario()" (click)="comentar(inc, caja)" title="Enviar comentario">
            @if (enviandoComentario()) {
              <span class="spinner"></span>
            } @else {
              <app-icon nombre="enviar" [tamano]="16" />
            }
          </button>
        </div>
      }

      <ng-container pie>
        @if (detalle(); as inc) {
          @if (auth.esAdmin()) {
            <button type="button" class="btn btn-secondary mr-auto text-red-600 hover:text-red-700" (click)="pedirEliminar(inc)">
              <app-icon nombre="eliminar" [tamano]="15" /> Eliminar
            </button>
          }
          <button type="button" class="btn btn-secondary" (click)="cerrarDetalle()">Cerrar</button>
          @if (puedeEditar(inc)) {
            <button type="button" class="btn btn-primary" (click)="abrirEditar(inc)">
              <app-icon nombre="editar" [tamano]="15" /> Editar
            </button>
          }
        }
      </ng-container>
    </app-drawer>

    <!-- ============ Asignar técnico ============ -->
    <app-modal
      [abierto]="!!asignando()"
      titulo="Asignar técnico"
      [codigo]="codigo('INC', asignando()?.id)"
      [subtitulo]="'Se creará una orden de mantenimiento programada para: ' + (asignando()?.titulo || '')"
      icono="usuario"
      tono="ambar"
      (cerrar)="asignando.set(null)"
    >
      <form [formGroup]="formAsignar" (ngSubmit)="asignar()" novalidate>
        <label class="field-label" for="asig-tecnico">Técnico <span class="req">*</span></label>
        <select id="asig-tecnico" class="input" formControlName="tecnicoId">
          <option [ngValue]="null" disabled>Selecciona un técnico…</option>
          @for (t of tecnicos(); track t.id) {
            <option [ngValue]="t.id">{{ t.nombre }} {{ t.apellido }} — {{ t.especialidad }} · {{ cargaDe(t) }} {{ cargaDe(t) === 1 ? 'orden activa' : 'órdenes activas' }}</option>
          }
        </select>
        @if (formAsignar.controls.tecnicoId.invalid && formAsignar.controls.tecnicoId.touched) {
          <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Selecciona un técnico.</p>
        }
        @if (!tecnicos().length) {
          <p class="hint-text">No hay técnicos registrados. Créalos primero en la sección Técnicos.</p>
        }

        <label class="field-label mt-4" for="asig-fecha">Fecha de inicio <span class="req">*</span></label>
        <input id="asig-fecha" type="datetime-local" class="input" formControlName="fechaInicio" />
        @if (formAsignar.controls.fechaInicio.invalid && formAsignar.controls.fechaInicio.touched) {
          <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Indica la fecha de inicio.</p>
        }

        <label class="field-label mt-4" for="asig-desc">Trabajo a realizar <span class="req">*</span></label>
        <textarea id="asig-desc" class="input" rows="3" maxlength="1000" formControlName="descripcion"></textarea>
        @if (formAsignar.controls.descripcion.invalid && formAsignar.controls.descripcion.touched) {
          <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Describe el trabajo a realizar.</p>
        }
        @if ((asignando()?.estado || '').toUpperCase() === 'ABIERTA') {
          <p class="hint-text">La incidencia pasará de Abierta a En progreso y quedará en el historial.</p>
        }

        <footer [class]="pie">
          <div class="ml-auto flex gap-2">
            <button type="button" class="btn btn-secondary" (click)="asignando.set(null)">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="guardando()">
              @if (guardando()) {
                <span class="spinner"></span>
              }
              Asignar
            </button>
          </div>
        </footer>
      </form>
    </app-modal>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      [procesando]="eliminando()"
      titulo="Eliminar incidencia"
      [mensaje]="'Se eliminará ' + codigo('INC', seleccionada()?.id) + ' · ' + (seleccionada()?.titulo || '') + '.'"
      detalle="También se borrarán su historial de estados, sus comentarios y sus órdenes de mantenimiento. Esta acción no se puede deshacer."
      (confirmar)="eliminar()"
      (cancelar)="confirmarAbierto.set(false)"
    />
  `,
})
export class IncidenciasComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly incidenciaService = inject(IncidenciaService);
  private readonly infraestructuraService = inject(InfraestructuraService);
  private readonly mantenimientoService = inject(MantenimientoService);
  private readonly tecnicoService = inject(TecnicoService);
  private readonly historialService = inject(HistorialEstadoService);
  private readonly comentarioService = inject(ComentarioIncidenciaService);
  private readonly contadores = inject(ContadoresService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly estados = ESTADOS_INCIDENCIA;
  readonly codigo = codigo;
  readonly tono = tono;
  readonly pie = PIE_MODAL;
  readonly tsec = TITULO_SECCION;
  readonly iniciales = iniciales;
  readonly tonoAvatar = tonoAvatar;
  readonly meta = metaEstado;
  readonly hace = haceCuanto;
  readonly activa = (i: Incidencia) => incidenciaActiva(i.estado);

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly eliminando = signal(false);
  readonly enviandoComentario = signal(false);
  readonly incidencias = signal<Incidencia[]>([]);
  readonly infraestructuras = signal<Infraestructura[]>([]);
  readonly mantenimientos = signal<Mantenimiento[]>([]);
  readonly historial = signal<HistorialEstado[]>([]);
  readonly comentarios = signal<ComentarioIncidencia[]>([]);
  readonly tecnicos = signal<Tecnico[]>([]);
  /** Incidencia a la que se está asignando técnico (modal abierto). */
  readonly asignando = signal<Incidencia | null>(null);

  readonly filtro = signal('');
  readonly filtroCategoria = signal('');
  readonly filtroAsignacion = signal('');
  /** Un usuario reportante empieza viendo sus propias incidencias. */
  readonly soloMias = signal(!this.auth.esGestor());
  readonly pestana = signal<Pestana>('ACTIVAS');

  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<Incidencia | null>(null);
  readonly seleccionada = signal<Incidencia | null>(null);
  private readonly detalleId = signal<number | null>(null);

  readonly formulario = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.maxLength(150)]],
    infraestructuraId: [null as number | null, [Validators.required]],
    estado: ['ABIERTA', [Validators.required]],
    descripcion: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  readonly formAsignar = this.fb.nonNullable.group({
    tecnicoId: [null as number | null, [Validators.required]],
    fechaInicio: ['', [Validators.required]],
    descripcion: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  private readonly valores = toSignal(this.formulario.valueChanges, { initialValue: this.formulario.value });
  private readonly queryParams = toSignal(this.route.queryParamMap);

  readonly detalle = computed(() => this.incidencias().find((i) => i.id === this.detalleId()) ?? null);

  readonly activas = computed(() => this.incidencias().filter((i) => incidenciaActiva(i.estado)));

  /** Categorías disponibles para filtrar (se envía el ID al backend). */
  readonly categorias = computed(() => {
    const mapa = new Map<number, string>();
    for (const i of this.infraestructuras()) {
      if (i.categoria?.id != null) {
        mapa.set(i.categoria.id, i.categoria.nombre);
      }
    }
    return [...mapa.entries()]
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });

  /** Mantenimiento más reciente (no cancelado) por incidencia. */
  private readonly ultimoMantenimiento = computed(() => {
    const mapa = new Map<number, Mantenimiento>();
    for (const m of this.mantenimientos()) {
      const id = m.incidencia?.id;
      if ((m.estado || '').toUpperCase() === 'CANCELADO') {
        continue;
      }
      if (id != null && (!mapa.has(id) || (m.id ?? 0) > (mapa.get(id)!.id ?? 0))) {
        mapa.set(id, m);
      }
    }
    return mapa;
  });

  readonly sinAsignar = computed(
    () => this.activas().filter((i) => !this.ultimoMantenimiento().has(i.id ?? -1)).length,
  );

  readonly tasaResolucion = computed(() => {
    const total = this.incidencias().length;
    return total ? Math.round(((total - this.activas().length) / total) * 100) : 0;
  });

  readonly pestanas = computed(() => [
    { valor: 'ACTIVAS', etiqueta: 'Activas', cantidad: this.activas().length },
    ...ESTADOS_INCIDENCIA.map((e) => ({ valor: e.valor, etiqueta: e.etiqueta, cantidad: this.contar(e.valor) })),
    { valor: 'TODAS', etiqueta: 'Todas', cantidad: this.incidencias().length },
  ]);

  readonly hayFiltros = computed(
    () => !!this.filtro().trim() || !!this.filtroCategoria() || !!this.filtroAsignacion(),
  );

  /* ---------- Tabla: paginación y filtros en el servidor ---------- */
  readonly pag = new PaginadorServidor(10);
  readonly tamanos = [10, 20, 50];
  readonly pagina = signal<Incidencia[]>([]);
  readonly cargandoTabla = signal(true);
  /** Se incrementa para volver a pedir la página actual tras crear/editar/eliminar. */
  private readonly recarga = signal(0);
  private datosCargados = false;

  /** La búsqueda espera 300 ms sin teclear antes de consultar al backend. */
  private readonly busqueda = toSignal(
    toObservable(this.filtro).pipe(debounceTime(300), distinctUntilChanged()),
    { initialValue: '' },
  );

  private readonly consulta = computed<FiltrosIncidencia>(() => {
    const pestana = this.pestana();
    this.recarga();
    return {
      page: this.pag.paginaApi(),
      size: this.pag.tamano(),
      sort: 'id,desc',
      q: this.busqueda(),
      activas: pestana === 'ACTIVAS',
      estado: pestana !== 'ACTIVAS' && pestana !== 'TODAS' ? pestana : '',
      categoriaId: Number(this.filtroCategoria()) || null,
      asignacion: this.filtroAsignacion() as FiltrosIncidencia['asignacion'],
      usuarioId: this.soloMias() ? (this.auth.usuario()?.id ?? null) : null,
    };
  });

  readonly infraPorCategoria = computed(() => {
    const grupos = new Map<string, Infraestructura[]>();
    for (const infra of this.infraestructuras()) {
      const clave = infra.categoria?.nombre || 'Sin categoría';
      grupos.set(clave, [...(grupos.get(clave) ?? []), infra]);
    }
    return [...grupos.entries()]
      .sort(([a], [b]) => a.localeCompare(b, 'es'))
      .map(([categoria, items]) => ({ categoria, items }));
  });

  readonly infraSeleccionada = computed(() => {
    const id = this.valores().infraestructuraId;
    return this.infraestructuras().find((i) => i.id === id) ?? null;
  });

  readonly cambiaEstado = computed(() => {
    const original = this.editando();
    return !!original && (original.estado || '').toUpperCase() !== this.valores().estado;
  });

  /** Opciones de estado (incluye el valor actual si es heredado). */
  readonly estadosOpciones = computed(() => {
    const actual = (this.editando()?.estado || '').toUpperCase();
    return actual && !ESTADOS_INCIDENCIA.some((e) => e.valor === actual)
      ? [...ESTADOS_INCIDENCIA, metaEstado(actual)]
      : ESTADOS_INCIDENCIA;
  });

  constructor() {
    // Cada cambio de filtros/página consulta GET /api/incidencias/paginado.
    // switchMap cancela la petición anterior si el usuario cambia de filtro rápido.
    toObservable(this.consulta)
      .pipe(
        tap(() => this.cargandoTabla.set(true)),
        switchMap((filtros) => this.incidenciaService.listarPaginado(filtros).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((respuesta) => {
        this.cargandoTabla.set(false);
        if (respuesta) {
          this.pagina.set(respuesta.content);
          this.pag.aplicar(respuesta);
        }
      });

    // Deep-links: ?nueva=1 abre el formulario, ?ver=ID abre el detalle.
    effect(() => {
      const params = this.queryParams();
      if (!params || this.cargando()) {
        return;
      }
      if (params.get('nueva')) {
        this.abrirCrear(Number(params.get('infra')) || null);
        this.limpiarQuery();
      }
      // Accesos directos desde el dashboard: ?mias=1, ?asignacion=sin
      if (params.get('mias')) {
        this.soloMias.set(true);
        this.limpiarQuery();
      }
      if (params.get('asignacion') === 'sin') {
        this.soloMias.set(false);
        this.filtroAsignacion.set('sin');
        this.limpiarQuery();
      }
      // Enlaces compartibles: ?estado=EN_PROCESO y ?q=texto
      const estado = params.get('estado');
      if (estado) {
        this.soloMias.set(false);
        this.pestana.set(estado.toUpperCase());
        this.limpiarQuery();
      }
      const q = params.get('q');
      if (q) {
        this.filtro.set(q);
        this.limpiarQuery();
      }
      const ver = Number(params.get('ver'));
      if (ver) {
        this.detalleId.set(ver);
        this.pestana.set('TODAS');
        this.limpiarQuery();
      }
    });
  }

  ngOnInit(): void {
    this.cargar();
  }

  contar(estado: string): number {
    return this.incidencias().filter((i) => (i.estado || '').toUpperCase() === estado).length;
  }

  responsable(inc: Incidencia): Mantenimiento | null {
    return this.ultimoMantenimiento().get(inc.id ?? -1) ?? null;
  }

  /** Solo ADMIN crea órdenes, y el backend admite una sola orden activa por incidencia. */
  puedeAsignar(inc: Incidencia): boolean {
    return (
      this.auth.esAdmin() &&
      this.activa(inc) &&
      !this.mantenimientos().some((m) => m.incidencia?.id === inc.id && mantenimientoActivo(m.estado))
    );
  }

  cargaDe(t: Tecnico): number {
    return this.mantenimientos().filter((m) => m.tecnico?.id === t.id && mantenimientoActivo(m.estado)).length;
  }

  abrirAsignar(inc: Incidencia): void {
    this.formAsignar.reset({
      tecnicoId: null,
      fechaInicio: aInputDatetime(ahoraLocalIso()),
      descripcion: `Atender ${codigo('INC', inc.id)}: ${inc.titulo}`.slice(0, 1000),
    });
    this.asignando.set(inc);
  }

  asignar(): void {
    const inc = this.asignando();
    if (!inc?.id || this.formAsignar.invalid) {
      this.formAsignar.markAllAsTouched();
      return;
    }
    const v = this.formAsignar.getRawValue();
    this.guardando.set(true);
    this.mantenimientoService
      .crear({
        descripcion: v.descripcion.trim(),
        fechaInicio: aApiDatetime(v.fechaInicio),
        fechaFin: null,
        estado: 'PROGRAMADO',
        observaciones: null,
        incidencia: { id: inc.id } as Incidencia,
        tecnico: { id: v.tecnicoId! } as Tecnico,
      })
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.asignando.set(null);
          const t = this.tecnicos().find((x) => x.id === v.tecnicoId);
          this.toast.success(`Técnico asignado${t ? ': ' + t.nombre + ' ' + t.apellido : ''}`);
          this.cargar(false);
        },
        error: () => this.guardando.set(false),
      });
  }

  mantenimientosDe(inc: Incidencia): Mantenimiento[] {
    return this.mantenimientos()
      .filter((m) => m.incidencia?.id === inc.id)
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  }

  historialDe(inc: Incidencia): HistorialEstado[] {
    return this.historial()
      .filter((h) => h.incidencia?.id === inc.id)
      .sort((a, b) => (aFecha(b.fechaCambio)?.getTime() ?? 0) - (aFecha(a.fechaCambio)?.getTime() ?? 0));
  }

  comentariosDe(inc: Incidencia): ComentarioIncidencia[] {
    return this.comentarios()
      .filter((c) => c.incidencia?.id === inc.id)
      .sort((a, b) => (aFecha(a.fechaCreacion)?.getTime() ?? 0) - (aFecha(b.fechaCreacion)?.getTime() ?? 0));
  }

  fechaLarga(valor?: string): string {
    const f = aFecha(valor);
    return f
      ? f.toLocaleString('es', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      : '—';
  }

  /** El backend permite editar a gestores y al propietario de la incidencia. */
  puedeEditar(inc: Incidencia): boolean {
    return this.auth.esGestor() || (inc.usuario?.id != null && inc.usuario.id === this.auth.usuario()?.id);
  }

  cambiarPestana(valor: Pestana): void {
    this.pestana.set(valor);
    this.pag.reiniciar();
  }

  limpiarFiltros(): void {
    this.filtro.set('');
    this.filtroCategoria.set('');
    this.filtroAsignacion.set('');
    this.pag.reiniciar();
  }

  invalido(campo: 'titulo' | 'infraestructuraId' | 'descripcion'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(infraestructuraId: number | null = null): void {
    this.editando.set(null);
    this.formulario.reset({ titulo: '', infraestructuraId, estado: 'ABIERTA', descripcion: '' });
    this.formulario.controls.estado.enable();
    this.modalAbierto.set(true);
  }

  abrirEditar(inc: Incidencia): void {
    this.editando.set(inc);
    this.formulario.reset({
      titulo: inc.titulo,
      infraestructuraId: inc.infraestructura?.id ?? null,
      estado: (inc.estado || 'ABIERTA').toUpperCase(),
      descripcion: inc.descripcion,
    });
    if (this.auth.esGestor()) {
      this.formulario.controls.estado.enable();
    } else {
      this.formulario.controls.estado.disable();
    }
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.editando.set(null);
  }

  abrirDetalle(inc: Incidencia): void {
    this.detalleId.set(inc.id ?? null);
  }

  cerrarDetalle(): void {
    this.detalleId.set(null);
  }

  guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { titulo, descripcion, estado, infraestructuraId } = this.formulario.getRawValue();
    const original = this.editando();

    this.guardando.set(true);
    this.auth
      .asegurarPerfil()
      .pipe(
        switchMap((yo) => {
          const payload: Incidencia = {
            titulo: titulo.trim(),
            descripcion: descripcion.trim(),
            estado: original ? estado : 'ABIERTA',
            infraestructura: { id: infraestructuraId! } as Infraestructura,
            // La validación del backend exige el usuario; en POST se reemplaza por el del token.
            usuario: { id: original?.usuario?.id ?? yo.id } as Usuario,
          };
          return original
            ? this.incidenciaService.actualizar(original.id!, { ...payload, id: original.id })
            : this.incidenciaService.crear(payload);
        }),
      )
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.toast.success(original ? 'Incidencia actualizada' : 'Incidencia registrada correctamente');
          this.cerrarModal();
          this.cargar();
        },
        error: () => {
          this.guardando.set(false);
        },
      });
  }

  cambiarEstadoRapido(inc: Incidencia, nuevo: string): void {
    if ((inc.estado || '').toUpperCase() === nuevo) {
      this.toast.info('La incidencia ya tiene ese estado.');
      return;
    }
    this.guardando.set(true);
    const payload: Incidencia = {
      ...inc,
      estado: nuevo,
      infraestructura: { id: inc.infraestructura?.id } as Infraestructura,
      usuario: { id: inc.usuario?.id } as Usuario,
    };
    this.incidenciaService
      .actualizar(inc.id!, payload)
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.toast.success(`Estado actualizado a ${metaEstado(nuevo).etiqueta}`);
          this.cargar(false);
        },
        error: () => {
          this.guardando.set(false);
        },
      });
  }

  comentar(inc: Incidencia, caja: HTMLTextAreaElement): void {
    const texto = caja.value.trim();
    if (!texto) {
      return;
    }
    this.enviandoComentario.set(true);
    this.auth
      .asegurarPerfil()
      .pipe(
        switchMap((yo) =>
          this.comentarioService.crear({
            incidencia: { id: inc.id } as Incidencia,
            autor: { id: yo.id } as Usuario,
            contenidoTexto: texto,
            fechaCreacion: ahoraLocalIso(),
          }),
        ),
      )
      .subscribe({
        next: () => {
          caja.value = '';
          this.enviandoComentario.set(false);
          this.comentarioService.listar().subscribe((datos) => this.comentarios.set(datos));
        },
        error: () => {
          this.enviandoComentario.set(false);
        },
      });
  }

  eliminarComentario(c: ComentarioIncidencia): void {
    if (!c.id) {
      return;
    }
    this.comentarioService.eliminar(c.id).subscribe({
      next: () => {
        this.comentarios.update((lista) => lista.filter((x) => x.id !== c.id));
        this.toast.success('Comentario eliminado');
      },
    });
  }

  pedirEliminar(inc: Incidencia): void {
    this.seleccionada.set(inc);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const inc = this.seleccionada();
    if (!inc?.id) {
      return;
    }
    this.eliminando.set(true);
    this.incidenciaService.eliminar(inc.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
        this.seleccionada.set(null);
        if (this.detalleId() === inc.id) {
          this.cerrarDetalle();
        }
        this.toast.success('Incidencia eliminada');
        this.cargar();
      },
      error: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
      },
    });
  }

  private limpiarQuery(): void {
    this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  private cargar(conSpinner = true): void {
    if (conSpinner && !this.incidencias().length) {
      this.cargando.set(true);
    }
    const vacio = catchError(() => of([]));
    forkJoin({
      incidencias: this.incidenciaService.listar(),
      infraestructuras: this.infraestructuraService.listar().pipe(vacio),
      mantenimientos: this.mantenimientoService.listar().pipe(vacio),
      historial: this.historialService.listar().pipe(vacio),
      comentarios: this.comentarioService.listar().pipe(vacio),
      tecnicos: this.tecnicoService.listar().pipe(vacio),
    }).subscribe({
      next: (d) => {
        this.incidencias.set(d.incidencias);
        this.infraestructuras.set(d.infraestructuras as Infraestructura[]);
        this.mantenimientos.set(d.mantenimientos as Mantenimiento[]);
        this.historial.set(d.historial as HistorialEstado[]);
        this.comentarios.set(d.comentarios as ComentarioIncidencia[]);
        this.tecnicos.set(d.tecnicos as Tecnico[]);
        this.cargando.set(false);
        this.contadores.refrescar();
        if (this.datosCargados) {
          this.recarga.update((n) => n + 1);
        }
        this.datosCargados = true;
      },
      error: () => this.cargando.set(false),
    });
  }
}
