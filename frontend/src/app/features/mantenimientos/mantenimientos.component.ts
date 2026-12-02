import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Incidencia } from '../../core/models/incidencia.model';
import { Mantenimiento } from '../../core/models/mantenimiento.model';
import { MaterialUsado } from '../../core/models/material-usado.model';
import { Tecnico } from '../../core/models/tecnico.model';
import { AuthService } from '../../core/services/auth.service';
import { ContadoresService } from '../../core/services/contadores.service';
import { IncidenciaService } from '../../core/services/incidencia.service';
import { MantenimientoService } from '../../core/services/mantenimiento.service';
import { MaterialUsadoService } from '../../core/services/material-usado.service';
import { TecnicoService } from '../../core/services/tecnico.service';
import { ToastService } from '../../core/services/toast.service';
import {
  ESTADOS_MANTENIMIENTO,
  MONEDA,
  codigo,
  formatoMoneda,
  incidenciaActiva,
  iniciales,
  mantenimientoActivo,
  metaEstado,
  tono,
  tonoAvatar,
} from '../../core/util/constantes';
import {
  aApiDatetime,
  aFecha,
  aInputDatetime,
  formatoDuracion,
  horasEntre,
} from '../../core/util/fechas';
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

/** fecha_fin >= fecha_inicio y fecha_fin obligatoria si está COMPLETADO. */
function validarFechas(grupo: AbstractControl): ValidationErrors | null {
  const inicio = grupo.get('fechaInicio')?.value as string;
  const fin = grupo.get('fechaFin')?.value as string;
  const estado = grupo.get('estado')?.value as string;
  if (inicio && fin && fin < inicio) {
    return { rangoFechas: true };
  }
  if (estado === 'COMPLETADO' && !fin) {
    return { finRequerido: true };
  }
  return null;
}

@Component({
  selector: 'app-mantenimientos',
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
      seccion="Operaciones"
      titulo="Gestión de Mantenimientos"
      subtitulo="Órdenes de trabajo vinculadas a incidencias: técnicos asignados, ventanas de intervención y materiales usados."
    >
      @if (auth.esAdmin()) {
        <button type="button" class="btn btn-primary" (click)="abrirCrear()">
          <app-icon nombre="mas" [tamano]="16" /> Nueva orden
        </button>
      }
    </app-page-header>

    <app-spinner [cargando]="cargando()" />

    @if (!cargando()) {
      <section class="escalonar mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <app-kpi-card etiqueta="En ejecución" [valor]="enEjecucion()" unidad="órdenes" icono="actividad" tono="azul">
          <ng-container pie><span>{{ mantenimientos().length }} órdenes en total</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Programados" [valor]="contar('PROGRAMADO')" unidad="órdenes" icono="calendario" tono="violeta">
          <ng-container pie>
            @if (proximo(); as p) {
              <span>Próximo: {{ p.fechaInicio | date: 'dd MMM, HH:mm' }}</span>
            } @else {
              <span>Sin próximas intervenciones</span>
            }
          </ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Duración media" [valor]="duracionMedia()" icono="reloj" tono="verde">
          <ng-container pie><span>Sobre {{ contar('COMPLETADO') }} {{ contar('COMPLETADO') === 1 ? 'orden completada' : 'órdenes completadas' }}</span></ng-container>
        </app-kpi-card>
        <app-kpi-card etiqueta="Costo de materiales" [valor]="formatoMoneda(costoTotal())" icono="paquete" tono="ambar">
          <ng-container pie><span>{{ materiales().length }} registros de material</span></ng-container>
        </app-kpi-card>
      </section>

      <section class="card overflow-hidden">
        <div class="border-b border-slate-300/40 p-4">
          <div class="tabs" role="tablist" aria-label="Filtrar por estado">
            @for (t of pestanas(); track t.valor) {
              <button type="button" role="tab" class="tab" [attr.aria-selected]="pestana() === t.valor" (click)="pestana.set(t.valor); pag.reiniciar()">
                {{ t.etiqueta }} <span class="tab-count">{{ t.cantidad }}</span>
              </button>
            }
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2.5 border-b border-slate-300/40 p-4">
          <label class="relative min-w-52 flex-1 sm:max-w-sm">
            <app-icon nombre="buscar" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              class="input pl-9"
              placeholder="Buscar por código, intervención, incidencia o técnico…"
              aria-label="Buscar mantenimientos"
              [value]="filtro()"
              (input)="filtro.set($any($event.target).value); pag.reiniciar()"
            />
          </label>
          <select class="input w-auto min-w-44 flex-1 sm:flex-none" aria-label="Filtrar por técnico" [value]="filtroTecnico()" (change)="filtroTecnico.set($any($event.target).value); pag.reiniciar()">
            <option value="">Técnico: todos</option>
            @for (t of tecnicos(); track t.id) {
              <option [value]="t.id" [selected]="filtroTecnico() === '' + t.id">{{ t.nombre }} {{ t.apellido }}{{ esMio(t) ? ' (yo)' : '' }}</option>
            }
          </select>
          @if (filtro() || filtroTecnico()) {
            <button type="button" class="btn btn-ghost btn-sm" (click)="filtro.set(''); filtroTecnico.set('')">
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
                  <th class="th">Intervención / incidencia</th>
                  <th class="th">Técnico asignado</th>
                  <th class="th">Ventana</th>
                  <th class="th text-right">Materiales</th>
                  <th class="th">Estado</th>
                  <th class="th text-right">Acciones</th>
                </tr>
              </thead>
              <tbody class="[&>tr:last-child>td]:border-b-0">
                @for (m of pag.items(); track m.id) {
                  <tr class="cursor-pointer" (click)="abrirDetalle(m)">
                    <td class="td"><span class="code">{{ codigo('MNT', m.id) }}</span></td>
                    <td class="td max-w-[340px]" [title]="m.observaciones || ''">
                      <span class="block font-semibold text-slate-900">{{ m.descripcion }}</span>
                      <span class="mt-0.5 block truncate text-[12.5px] text-slate-500">
                        <span class="font-mono text-[11px]">{{ codigo('INC', m.incidencia.id) }}</span> · {{ m.incidencia.titulo }}
                      </span>
                    </td>
                    <td class="td">
                      <span class="flex items-center gap-2.5">
                        <span class="grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-bold ring-1 ring-inset" [class]="tono(tonoAvatar(m.tecnico.nombre + m.tecnico.apellido)).tile">
                          {{ iniciales(m.tecnico.nombre + ' ' + m.tecnico.apellido) }}
                        </span>
                        <span class="min-w-0">
                          <span class="block font-semibold whitespace-nowrap text-slate-900">{{ m.tecnico.nombre }} {{ m.tecnico.apellido }}</span>
                          <span class="block text-[12.5px] text-slate-500">{{ m.tecnico.especialidad }}</span>
                        </span>
                      </span>
                    </td>
                    <td class="td whitespace-nowrap">
                      <span class="block font-medium text-slate-900 tabular-nums">{{ m.fechaInicio | date: 'dd/MM/yy HH:mm' }}</span>
                      <span class="block text-[12.5px] text-slate-500">
                        @if (m.fechaFin) {
                          {{ duracion(m) }} · fin {{ m.fechaFin | date: 'dd/MM HH:mm' }}
                        } @else {
                          Sin fecha de fin
                        }
                      </span>
                    </td>
                    <td class="td text-right whitespace-nowrap">
                      <span class="block font-semibold text-slate-900 tabular-nums">{{ formatoMoneda(costoDe(m)) }}</span>
                      <span class="block text-[12.5px] text-slate-500">{{ materialesDe(m).length }} {{ materialesDe(m).length === 1 ? 'ítem' : 'ítems' }}</span>
                    </td>
                    <td class="td"><app-estado-badge [estado]="m.estado" /></td>
                    <td class="td text-right whitespace-nowrap" (click)="$event.stopPropagation()">
                      <div class="inline-flex gap-0.5">
                        <button type="button" class="btn-icon" title="Ver detalle" (click)="abrirDetalle(m)"><app-icon nombre="ver" [tamano]="16" /></button>
                        @if (auth.esGestor()) {
                          <button type="button" class="btn-icon" title="Editar" (click)="abrirEditar(m)"><app-icon nombre="editar" [tamano]="16" /></button>
                        }
                        @if (auth.esAdmin()) {
                          <button type="button" class="btn-icon btn-icon-danger" title="Eliminar" (click)="pedirEliminar(m)"><app-icon nombre="eliminar" [tamano]="16" /></button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-paginador [paginador]="pag" entidad="órdenes" />
        } @else {
          <app-empty-state
            icono="llave"
            [titulo]="mantenimientos().length ? 'Sin coincidencias' : 'No hay órdenes de mantenimiento'"
            [mensaje]="mantenimientos().length ? 'Prueba con otros filtros.' : 'Programa una intervención a partir de una incidencia activa.'"
          />
        }
      </section>
    }

    <!-- ============ Formulario ============ -->
    <app-modal
      [abierto]="modalAbierto()"
      [titulo]="editando() ? 'Editar orden de mantenimiento' : 'Nueva orden de mantenimiento'"
      [codigo]="editando() ? codigo('MNT', editando()!.id) : ''"
      subtitulo="Vincula la intervención a una incidencia y asigna al técnico responsable."
      icono="llave"
      tono="violeta"
      tamano="lg"
      (cerrar)="cerrarModal()"
    >
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="divide-y divide-slate-200 [&>section]:py-5 [&>section:first-child]:pt-0">
          <section>
            <h3 class="section-title"><app-icon nombre="alerta" [tamano]="15" class="text-indigo-600" /> Orden de trabajo</h3>
            <label class="field-label" for="incidencia">Incidencia asociada <span class="req">*</span></label>
            <div class="relative">
              <app-icon nombre="alerta" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <select id="incidencia" class="input pl-9" formControlName="incidenciaId">
                <option [ngValue]="null" disabled>Selecciona una incidencia…</option>
                @for (inc of incidenciasOpciones(); track inc.id) {
                  <option [ngValue]="inc.id">{{ codigo('INC', inc.id) }} · {{ inc.titulo }} ({{ meta(inc.estado).etiqueta }})</option>
                }
              </select>
            </div>
            @if (invalido('incidenciaId')) {
              <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Selecciona la incidencia.</p>
            } @else {
              <p class="hint-text">Solo se listan incidencias activas.</p>
            }

            <label class="field-label mt-4" for="descripcion">Descripción de la intervención <span class="req">*</span>
              <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ formulario.controls.descripcion.value.length }}/1000</span>
            </label>
            <textarea id="descripcion" class="input" rows="3" formControlName="descripcion" maxlength="1000" placeholder="Trabajo a realizar, componentes a revisar o reemplazar…"></textarea>
            @if (invalido('descripcion')) {
              <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> La descripción es obligatoria.</p>
            }
          </section>

          <section>
            <h3 class="section-title"><app-icon nombre="tecnico" [tamano]="15" class="text-indigo-600" /> Asignación y planificación</h3>
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label class="field-label" for="tecnico">Técnico responsable <span class="req">*</span></label>
                <div class="relative">
                  <app-icon nombre="tecnico" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                  <select id="tecnico" class="input pl-9" formControlName="tecnicoId">
                    <option [ngValue]="null" disabled>Selecciona un técnico…</option>
                    @for (t of tecnicos(); track t.id) {
                      <option [ngValue]="t.id">{{ t.nombre }} {{ t.apellido }} — {{ t.especialidad }} · {{ carga(t) }} {{ carga(t) === 1 ? 'orden activa' : 'órdenes activas' }}</option>
                    }
                  </select>
                </div>
                @if (invalido('tecnicoId')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Asigna un técnico.</p>
                }
              </div>
              <div>
                <label class="field-label" for="fechaInicio">Inicio <span class="req">*</span></label>
                <input id="fechaInicio" type="datetime-local" class="input" formControlName="fechaInicio" />
                @if (invalido('fechaInicio')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Indica la fecha de inicio.</p>
                }
              </div>
              <div>
                <label class="field-label" for="fechaFin">Fin
                  @if (formulario.controls.estado.value === 'COMPLETADO') {
                    <span class="req">*</span>
                  } @else {
                    <span class="ml-auto text-[11.5px] font-medium text-slate-400">opcional</span>
                  }
                </label>
                <input id="fechaFin" type="datetime-local" class="input" formControlName="fechaFin" [min]="formulario.controls.fechaInicio.value" />
                @if (formulario.hasError('rangoFechas')) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Debe ser posterior al inicio.</p>
                } @else if (formulario.hasError('finRequerido') && formulario.touched) {
                  <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Requerida para órdenes completadas.</p>
                }
              </div>
              <div class="sm:col-span-2">
                <span class="field-label">Estado <span class="req">*</span></span>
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
              </div>
              <div class="sm:col-span-2">
                <label class="field-label" for="observaciones">Observaciones
                  <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ formulario.controls.observaciones.value.length }}/500</span>
                </label>
                <textarea id="observaciones" class="input" rows="2" formControlName="observaciones" maxlength="500" placeholder="Hallazgos, recomendaciones o motivo de cancelación…"></textarea>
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
              {{ editando() ? 'Guardar cambios' : 'Crear orden' }}
            </button>
          </div>
        </footer>
      </form>
    </app-modal>

    <!-- ============ Detalle ============ -->
    <app-drawer
      [abierto]="!!detalle()"
      [titulo]="detalle()?.descripcion ?? ''"
      [codigo]="codigo('MNT', detalle()?.id)"
      icono="llave"
      [tono]="meta(detalle()?.estado).tono"
      (cerrar)="detalleId.set(null)"
    >
      @if (detalle(); as m) {
        <app-estado-badge cabecera [estado]="m.estado" />
      }
      @if (detalle(); as m) {
        <dl class="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          <div>
            <dt class="eyebrow mb-1 text-slate-400">Incidencia</dt>
            <dd>
              <a [routerLink]="['/incidencias']" [queryParams]="{ ver: m.incidencia.id }" class="code hover:ring-indigo-400">{{ codigo('INC', m.incidencia.id) }}</a>
              <span class="mt-1 block text-[13px] text-slate-600">{{ m.incidencia.titulo }}</span>
            </dd>
          </div>
          <div><dt class="eyebrow mb-1 text-slate-400">Activo</dt><dd class="font-medium text-slate-900">{{ m.incidencia.infraestructura.nombre || '—' }}</dd></div>
          <div>
            <dt class="eyebrow mb-1 text-slate-400">Técnico</dt>
            <dd class="flex items-center gap-2 font-medium text-slate-900">
              <span class="grid size-7 place-items-center rounded-full text-[10px] font-bold ring-1 ring-inset" [class]="tono(tonoAvatar(m.tecnico.nombre + m.tecnico.apellido)).tile">{{ iniciales(m.tecnico.nombre + ' ' + m.tecnico.apellido) }}</span>
              <span>{{ m.tecnico.nombre }} {{ m.tecnico.apellido }}<span class="block text-xs font-normal text-slate-500 tabular-nums">{{ m.tecnico.telefono }}</span></span>
            </dd>
          </div>
          <div><dt class="eyebrow mb-1 text-slate-400">Especialidad</dt><dd class="font-medium text-slate-900">{{ m.tecnico.especialidad }}</dd></div>
          <div><dt class="eyebrow mb-1 text-slate-400">Inicio</dt><dd class="font-medium text-slate-900 tabular-nums">{{ m.fechaInicio | date: 'dd/MM/yyyy HH:mm' }}</dd></div>
          <div>
            <dt class="eyebrow mb-1 text-slate-400">Fin · duración</dt>
            <dd class="font-medium text-slate-900 tabular-nums">
              @if (m.fechaFin) {
                {{ m.fechaFin | date: 'dd/MM/yyyy HH:mm' }} · {{ duracion(m) }}
              } @else {
                <span class="font-normal text-slate-500">Pendiente</span>
              }
            </dd>
          </div>
        </dl>

        @if (m.observaciones) {
          <h3 [class]="tsec"><app-icon nombre="comentario" [tamano]="16" class="text-slate-400" /> Observaciones</h3>
          <p class="text-[13.5px] leading-relaxed whitespace-pre-wrap text-slate-600">{{ m.observaciones }}</p>
        }

        <h3 [class]="tsec">
          <app-icon nombre="paquete" [tamano]="16" class="text-slate-400" /> Materiales usados
          <span class="badge badge-sm ml-auto bg-amber-50 text-amber-700 ring-amber-200">{{ formatoMoneda(costoDe(m)) }}</span>
        </h3>

        @if (materialesDe(m).length) {
          <div class="overflow-hidden rounded-xl ring-1 ring-slate-300/50">
            <table class="w-full border-separate border-spacing-0 text-[13px]">
              <thead>
                <tr>
                  <th class="th">Material</th>
                  <th class="th text-right">Cant.</th>
                  <th class="th text-right">C. unit.</th>
                  <th class="th text-right">Subtotal</th>
                  @if (auth.esAdmin()) {
                    <th class="th"><span class="sr-only">Acción</span></th>
                  }
                </tr>
              </thead>
              <tbody class="[&>tr:last-child>td]:border-b-0">
                @for (mat of materialesDe(m); track mat.id) {
                  <tr>
                    <td class="td font-medium text-slate-900">{{ mat.nombreMaterial }}</td>
                    <td class="td text-right tabular-nums">{{ mat.cantidad }}</td>
                    <td class="td text-right tabular-nums">{{ mat.costoUnitario != null ? formatoMoneda(mat.costoUnitario) : '—' }}</td>
                    <td class="td text-right font-semibold text-slate-900 tabular-nums">{{ formatoMoneda(mat.cantidad * (mat.costoUnitario ?? 0)) }}</td>
                    @if (auth.esAdmin()) {
                      <td class="td w-10 text-right">
                        <button type="button" class="btn-icon btn-icon-danger size-7" title="Quitar material" (click)="eliminarMaterial(mat)"><app-icon nombre="eliminar" [tamano]="14" /></button>
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <p class="text-[13px] text-slate-500">No se han registrado materiales para esta orden.</p>
        }

        @if (auth.esGestor()) {
          <form class="mt-3 rounded-xl bg-slate-500/5 p-4 ring-1 ring-slate-300/50" [formGroup]="formMaterial" (ngSubmit)="agregarMaterial(m)" novalidate>
            <p class="section-title mb-2.5"><app-icon nombre="mas" [tamano]="14" class="text-indigo-600" /> Agregar material</p>
            <input class="input" formControlName="nombreMaterial" maxlength="150" placeholder="Nombre del material (ej. Cable UTP Cat6)" aria-label="Nombre del material" />
            <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label class="field-label" for="cantidad">Cantidad</label>
                <input id="cantidad" type="number" min="1" step="1" class="input tabular-nums" formControlName="cantidad" />
              </div>
              <div>
                <label class="field-label" for="costo">Costo unit. ({{ moneda }})</label>
                <input id="costo" type="number" min="0" step="0.01" class="input tabular-nums" formControlName="costoUnitario" placeholder="Opcional" />
              </div>
              <div class="flex items-end">
                <button type="submit" class="btn btn-primary h-10 w-full" [disabled]="formMaterial.invalid || guardandoMaterial()">
                  @if (guardandoMaterial()) {
                    <span class="spinner"></span>
                  }
                  Agregar
                </button>
              </div>
            </div>
            @if (formMaterial.controls.cantidad.invalid && formMaterial.controls.cantidad.dirty) {
              <p class="error-text">La cantidad mínima es 1.</p>
            }
          </form>
        }
      }

      <ng-container pie>
        @if (detalle(); as m) {
          <button type="button" class="btn btn-secondary" (click)="detalleId.set(null)">Cerrar</button>
          @if (auth.esGestor()) {
            <button type="button" class="btn btn-primary" (click)="abrirEditar(m)">
              <app-icon nombre="editar" [tamano]="15" /> Editar orden
            </button>
          }
        }
      </ng-container>
    </app-drawer>

    <app-confirm-dialog
      [abierto]="confirmarAbierto()"
      [procesando]="eliminando()"
      titulo="Eliminar orden de mantenimiento"
      [mensaje]="'Se eliminará ' + codigo('MNT', seleccionado()?.id) + ' · ' + (seleccionado()?.descripcion || '') + '.'"
      detalle="Los materiales registrados en esta orden también se eliminarán."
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
  private readonly materialService = inject(MaterialUsadoService);
  private readonly contadores = inject(ContadoresService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly codigo = codigo;
  readonly tono = tono;
  readonly pie = PIE_MODAL;
  readonly tsec = TITULO_SECCION;
  readonly iniciales = iniciales;
  readonly tonoAvatar = tonoAvatar;
  readonly meta = metaEstado;
  readonly formatoMoneda = formatoMoneda;
  readonly moneda = MONEDA;

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly guardandoMaterial = signal(false);
  readonly eliminando = signal(false);
  readonly mantenimientos = signal<Mantenimiento[]>([]);
  readonly incidencias = signal<Incidencia[]>([]);
  readonly tecnicos = signal<Tecnico[]>([]);
  readonly materiales = signal<MaterialUsado[]>([]);

  readonly filtro = signal('');
  readonly filtroTecnico = signal('');
  readonly pestana = signal('ACTIVOS');
  readonly modalAbierto = signal(false);
  readonly confirmarAbierto = signal(false);
  readonly editando = signal<Mantenimiento | null>(null);
  readonly seleccionado = signal<Mantenimiento | null>(null);
  readonly detalleId = signal<number | null>(null);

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
    { validators: validarFechas },
  );

  readonly formMaterial = this.fb.nonNullable.group({
    nombreMaterial: ['', [Validators.required, Validators.maxLength(150)]],
    cantidad: [1, [Validators.required, Validators.min(1)]],
    costoUnitario: [null as number | null, [Validators.min(0)]],
  });

  private readonly queryParams = toSignal(this.route.queryParamMap);

  readonly detalle = computed(() => this.mantenimientos().find((m) => m.id === this.detalleId()) ?? null);

  readonly enEjecucion = computed(
    () => this.mantenimientos().filter((m) => ['EN_EJECUCION', 'EN_PROGRESO'].includes((m.estado || '').toUpperCase())).length,
  );

  readonly proximo = computed(() => {
    const ahora = Date.now();
    return (
      this.mantenimientos()
        .filter((m) => (m.estado || '').toUpperCase() === 'PROGRAMADO' && (aFecha(m.fechaInicio)?.getTime() ?? 0) >= ahora)
        .sort((a, b) => (aFecha(a.fechaInicio)?.getTime() ?? 0) - (aFecha(b.fechaInicio)?.getTime() ?? 0))[0] ?? null
    );
  });

  readonly duracionMedia = computed(() => {
    const horas = this.mantenimientos()
      .filter((m) => (m.estado || '').toUpperCase() === 'COMPLETADO')
      .map((m) => horasEntre(m.fechaInicio, m.fechaFin))
      .filter((h): h is number => h != null && h >= 0);
    return horas.length ? formatoDuracion(horas.reduce((a, b) => a + b, 0) / horas.length) : '—';
  });

  private readonly materialesPorMant = computed(() => {
    const mapa = new Map<number, MaterialUsado[]>();
    for (const mat of this.materiales()) {
      const id = mat.mantenimiento?.id;
      if (id != null) {
        mapa.set(id, [...(mapa.get(id) ?? []), mat]);
      }
    }
    return mapa;
  });

  readonly costoTotal = computed(() =>
    this.materiales().reduce((t, m) => t + (m.cantidad || 0) * Number(m.costoUnitario ?? 0), 0),
  );

  private readonly cargaPorTecnico = computed(() => {
    const mapa = new Map<number, number>();
    for (const m of this.mantenimientos()) {
      if (mantenimientoActivo(m.estado) && m.tecnico?.id != null) {
        mapa.set(m.tecnico.id, (mapa.get(m.tecnico.id) ?? 0) + 1);
      }
    }
    return mapa;
  });

  /** Los contadores de las pestañas respetan el filtro de técnico (si no, "Activos 6" con 1 fila visible). */
  readonly pestanas = computed(() => {
    const tecnico = Number(this.filtroTecnico()) || null;
    const base = tecnico ? this.mantenimientos().filter((m) => m.tecnico?.id === tecnico) : this.mantenimientos();
    const de = (valor: string) =>
      base.filter((m) => {
        const e = (m.estado || '').toUpperCase();
        return valor === 'EN_EJECUCION' ? e === 'EN_EJECUCION' || e === 'EN_PROGRESO' : e === valor;
      }).length;
    return [
      { valor: 'ACTIVOS', etiqueta: 'Activos', cantidad: base.filter((m) => mantenimientoActivo(m.estado)).length },
      ...ESTADOS_MANTENIMIENTO.map((e) => ({ valor: e.valor, etiqueta: e.etiqueta, cantidad: de(e.valor) })),
      { valor: 'TODOS', etiqueta: 'Todos', cantidad: base.length },
    ];
  });

  readonly filtrados = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    const pestana = this.pestana();
    const tecnico = Number(this.filtroTecnico()) || null;
    return this.mantenimientos()
      .filter((m) => {
        const estado = (m.estado || '').toUpperCase();
        if (pestana === 'ACTIVOS' && !mantenimientoActivo(estado)) return false;
        if (pestana === 'EN_EJECUCION' && !['EN_EJECUCION', 'EN_PROGRESO'].includes(estado)) return false;
        if (!['ACTIVOS', 'TODOS', 'EN_EJECUCION'].includes(pestana) && estado !== pestana) return false;
        if (tecnico && m.tecnico?.id !== tecnico) return false;
        if (!texto) return true;
        return [
          codigo('MNT', m.id),
          codigo('INC', m.incidencia?.id),
          m.descripcion,
          m.incidencia?.titulo,
          m.tecnico?.nombre,
          m.tecnico?.apellido,
        ]
          .join(' ')
          .toLowerCase()
          .includes(texto);
      })
      .sort((a, b) => (aFecha(b.fechaInicio)?.getTime() ?? 0) - (aFecha(a.fechaInicio)?.getTime() ?? 0));
  });

  readonly pag = new Paginador(this.filtrados, 10);

  /** Incidencias activas + la ya vinculada al editar. */
  readonly incidenciasOpciones = computed(() => {
    const actual = this.editando()?.incidencia?.id;
    return this.incidencias()
      .filter((i) => incidenciaActiva(i.estado) || i.id === actual)
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  });

  readonly estadosOpciones = computed(() => {
    const actual = (this.editando()?.estado || '').toUpperCase();
    return actual && !ESTADOS_MANTENIMIENTO.some((e) => e.valor === actual)
      ? [...ESTADOS_MANTENIMIENTO, metaEstado(actual)]
      : ESTADOS_MANTENIMIENTO;
  });

  private preseleccionado = false;

  /**
   * Un TECNICO empieza viendo sus propias órdenes. La tabla tecnicos no tiene
   * FK a usuarios, así que se vinculan por el correo.
   */
  private preseleccionarMisOrdenes(forzar = false): void {
    if (this.preseleccionado && !forzar) {
      return;
    }
    this.preseleccionado = true;
    if (this.auth.rol() !== 'TECNICO' && !forzar) {
      return;
    }
    const correo = this.auth.usuario()?.correo?.toLowerCase();
    const propio = this.tecnicos().find((t) => t.correo?.toLowerCase() === correo);
    if (propio?.id != null) {
      this.filtroTecnico.set(String(propio.id));
    }
  }

  constructor() {
    effect(() => {
      const params = this.queryParams();
      if (!params || this.cargando()) {
        return;
      }
      if (params.get('mias')) {
        this.preseleccionarMisOrdenes(true);
        this.router.navigate([], { queryParams: {}, replaceUrl: true });
      }
      const ver = Number(params.get('ver'));
      const nuevo = Number(params.get('nuevo'));
      if (ver) {
        this.detalleId.set(ver);
        this.pestana.set('TODOS');
      }
      if (nuevo && this.auth.esAdmin()) {
        this.abrirCrear(nuevo);
      }
      if (ver || nuevo) {
        this.router.navigate([], { queryParams: {}, replaceUrl: true });
      }
    });
  }

  ngOnInit(): void {
    this.cargar();
  }

  contar(estado: string): number {
    return this.mantenimientos().filter((m) => (m.estado || '').toUpperCase() === estado).length;
  }

  /** El técnico vinculado por correo con el usuario actual. */
  esMio(t: Tecnico): boolean {
    const correo = this.auth.usuario()?.correo?.toLowerCase();
    return !!correo && t.correo?.toLowerCase() === correo;
  }

  carga(t: Tecnico): number {
    return this.cargaPorTecnico().get(t.id ?? -1) ?? 0;
  }

  materialesDe(m: Mantenimiento): MaterialUsado[] {
    return this.materialesPorMant().get(m.id ?? -1) ?? [];
  }

  costoDe(m: Mantenimiento): number {
    return this.materialesDe(m).reduce((t, mat) => t + mat.cantidad * Number(mat.costoUnitario ?? 0), 0);
  }

  duracion(m: Mantenimiento): string {
    return formatoDuracion(horasEntre(m.fechaInicio, m.fechaFin));
  }

  invalido(campo: 'descripcion' | 'incidenciaId' | 'tecnicoId' | 'fechaInicio'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  abrirCrear(incidenciaId: number | null = null): void {
    this.editando.set(null);
    this.formulario.reset({
      descripcion: '',
      incidenciaId,
      tecnicoId: null,
      fechaInicio: '',
      fechaFin: '',
      estado: 'PROGRAMADO',
      observaciones: '',
    });
    this.modalAbierto.set(true);
  }

  abrirEditar(m: Mantenimiento): void {
    this.editando.set(m);
    this.formulario.reset({
      descripcion: m.descripcion,
      incidenciaId: m.incidencia?.id ?? null,
      tecnicoId: m.tecnico?.id ?? null,
      fechaInicio: aInputDatetime(m.fechaInicio),
      fechaFin: aInputDatetime(m.fechaFin),
      estado: (m.estado || 'PROGRAMADO').toUpperCase(),
      observaciones: m.observaciones ?? '',
    });
    this.modalAbierto.set(true);
  }

  abrirDetalle(m: Mantenimiento): void {
    this.formMaterial.reset({ nombreMaterial: '', cantidad: 1, costoUnitario: null });
    this.detalleId.set(m.id ?? null);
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
    const payload: Mantenimiento = {
      descripcion: v.descripcion.trim(),
      fechaInicio: aApiDatetime(v.fechaInicio),
      fechaFin: v.fechaFin ? aApiDatetime(v.fechaFin) : null,
      estado: v.estado,
      observaciones: v.observaciones.trim() || null,
      incidencia: { id: v.incidenciaId! } as Incidencia,
      tecnico: { id: v.tecnicoId! } as Tecnico,
    };
    const original = this.editando();
    this.guardando.set(true);
    const peticion = original
      ? this.mantenimientoService.actualizar(original.id!, { ...payload, id: original.id })
      : this.mantenimientoService.crear(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success(original ? 'Orden actualizada' : 'Orden de mantenimiento creada');
        this.cerrarModal();
        this.cargar();
      },
      error: () => {
        this.guardando.set(false);
      },
    });
  }

  agregarMaterial(m: Mantenimiento): void {
    if (this.formMaterial.invalid) {
      this.formMaterial.markAllAsTouched();
      return;
    }
    const v = this.formMaterial.getRawValue();
    this.guardandoMaterial.set(true);
    this.materialService
      .crear({
        mantenimiento: { id: m.id } as Mantenimiento,
        nombreMaterial: v.nombreMaterial.trim(),
        cantidad: Number(v.cantidad),
        costoUnitario: v.costoUnitario === null || (v.costoUnitario as unknown) === '' ? null : Number(v.costoUnitario),
      })
      .subscribe({
        next: () => {
          this.guardandoMaterial.set(false);
          this.formMaterial.reset({ nombreMaterial: '', cantidad: 1, costoUnitario: null });
          this.toast.success('Material agregado');
          this.recargarMateriales();
        },
        error: () => {
          this.guardandoMaterial.set(false);
        },
      });
  }

  eliminarMaterial(mat: MaterialUsado): void {
    if (!mat.id) {
      return;
    }
    this.materialService.eliminar(mat.id).subscribe({
      next: () => {
        this.materiales.update((lista) => lista.filter((x) => x.id !== mat.id));
        this.toast.success('Material eliminado');
      },
    });
  }

  pedirEliminar(m: Mantenimiento): void {
    this.seleccionado.set(m);
    this.confirmarAbierto.set(true);
  }

  eliminar(): void {
    const m = this.seleccionado();
    if (!m?.id) {
      return;
    }
    this.eliminando.set(true);
    this.mantenimientoService.eliminar(m.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
        this.seleccionado.set(null);
        if (this.detalleId() === m.id) {
          this.detalleId.set(null);
        }
        this.toast.success('Orden eliminada');
        this.cargar();
      },
      error: () => {
        this.eliminando.set(false);
        this.confirmarAbierto.set(false);
      },
    });
  }

  private recargarMateriales(): void {
    this.materialService.listar().subscribe((datos) => this.materiales.set(datos));
  }

  private cargar(): void {
    if (!this.mantenimientos().length) {
      this.cargando.set(true);
    }
    const vacio = catchError(() => of([]));
    forkJoin({
      mantenimientos: this.mantenimientoService.listar(),
      incidencias: this.incidenciaService.listar().pipe(vacio),
      tecnicos: this.tecnicoService.listar().pipe(vacio),
      materiales: this.materialService.listar().pipe(vacio),
    }).subscribe({
      next: (d) => {
        this.mantenimientos.set(d.mantenimientos);
        this.incidencias.set(d.incidencias as Incidencia[]);
        this.tecnicos.set(d.tecnicos as Tecnico[]);
        this.preseleccionarMisOrdenes();
        this.materiales.set(d.materiales as MaterialUsado[]);
        this.cargando.set(false);
        this.contadores.refrescar();
      },
      error: () => this.cargando.set(false),
    });
  }
}
