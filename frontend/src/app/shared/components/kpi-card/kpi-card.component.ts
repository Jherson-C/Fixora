import { Component, computed, input } from '@angular/core';
import { Tono, tono } from '../../../core/util/constantes';
import { IconComponent, NombreIcono } from '../icon/icon.component';

/** Tarjeta de indicador. El pie (atributo `pie`) muestra el desglose real. */
@Component({
  selector: 'app-kpi-card',
  imports: [IconComponent],
  host: { class: 'block min-w-0' },
  template: `
    <article class="card group relative flex h-full animate-aparecer flex-col overflow-hidden p-4 transition-transform hover:-translate-y-0.5 sm:p-5">
      <!-- Resplandor del tono -->
      <div
        class="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full opacity-[0.16] blur-2xl transition-opacity group-hover:opacity-25"
        [class]="clases().dot"
        aria-hidden="true"
      ></div>
      <div class="pointer-events-none absolute inset-x-0 top-0 h-0.5 opacity-70" [class]="clases().dot" aria-hidden="true"></div>

      <div class="relative flex items-start justify-between gap-3">
        <span class="eyebrow text-slate-500">{{ etiqueta() }}</span>
        <span class="grid size-10 shrink-0 place-items-center rounded-xl shadow-sm ring-1 ring-inset" [class]="clases().tile">
          <app-icon [nombre]="icono()" [tamano]="19" />
        </span>
      </div>
      <div class="relative mt-1 flex items-baseline gap-2">
        <span class="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-[32px]">{{ valor() }}</span>
        @if (unidad()) {
          <span class="text-[13px] font-medium text-slate-500">{{ unidad() }}</span>
        }
      </div>
      <div
        class="relative mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-3 text-xs text-slate-500 empty:hidden [&:not(:empty)]:mt-4"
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
