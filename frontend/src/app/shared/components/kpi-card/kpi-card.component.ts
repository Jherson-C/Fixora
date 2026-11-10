import { Component, computed, input } from '@angular/core';
import { Tono, tono } from '../../../core/util/constantes';
import { ContarDirective } from '../../directives/contar.directive';
import { IconComponent, NombreIcono } from '../icon/icon.component';

/**
 * Tarjeta de indicador en vidrio.
 *  - `[grafico]`: mini visualización a la derecha de la cifra (sparkline, medidor…).
 *  - `[pie]`: desglose real bajo la cifra.
 */
@Component({
  selector: 'app-kpi-card',
  imports: [IconComponent, ContarDirective],
  host: { class: 'block min-w-0' },
  template: `
    <article class="card card-viva relative flex h-full flex-col overflow-hidden p-4 sm:p-5">
      <!-- Resplandor del tono, detrás del vidrio -->
      <div class="pointer-events-none absolute -top-14 -right-12 -z-10 size-40 rounded-full opacity-25 blur-3xl" [class]="clases().dot" aria-hidden="true"></div>

      <div class="flex items-center gap-2.5">
        <span class="grid size-8 shrink-0 place-items-center rounded-lg ring-1 ring-inset" [class]="clases().tile">
          <app-icon [nombre]="icono()" [tamano]="16" />
        </span>
        <span class="min-w-0 truncate text-[13px] font-medium text-slate-600" [title]="etiqueta()">{{ etiqueta() }}</span>
      </div>

      <div class="mt-3 flex items-end justify-between gap-3">
        <div class="flex min-w-0 items-baseline gap-2">
          <span class="cifra text-[26px] leading-none font-semibold text-slate-900 sm:text-[32px]" [appContar]="valor()"></span>
          @if (unidad()) {
            <span class="truncate text-[13px] text-slate-500">{{ unidad() }}</span>
          }
        </div>
        <div class="h-12 w-[42%] max-w-28 shrink-0 empty:hidden"><ng-content select="[grafico]" /></div>
      </div>

      <div
        class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-300/40 pt-3 text-xs text-slate-500 empty:hidden [&:not(:empty)]:mt-4"
      ><ng-content select="[pie]" /></div>
    </article>
  `,
})
export class KpiCardComponent {
  readonly etiqueta = input.required<string>();
  readonly valor = input.required<string | number>();
  readonly unidad = input('');
  readonly icono = input<NombreIcono>('grafico');
  readonly tono = input<Tono>('azul');

  readonly clases = computed(() => tono(this.tono()));
}
