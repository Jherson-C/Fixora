import { Component, computed, input, signal } from '@angular/core';
import { AlVerDirective } from '../../directives/al-ver.directive';
import { ContarDirective } from '../../directives/contar.directive';
import { GrupoBarras, SerieBarras } from './barras.component';

/**
 * Ranking en barras horizontales apiladas: pensado para categorías con
 * nombres largos y conteos pequeños. Cada fila muestra su total; el hover
 * (o el foco con teclado) abre el desglose por serie.
 */
@Component({
  hostDirectives: [AlVerDirective],
  selector: 'app-ranking-barras',
  imports: [ContarDirective],
  host: { class: 'block' },
  template: `
    <div class="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      @if (lider(); as l) {
        <p class="text-[13px] text-slate-600">
          <strong class="font-semibold text-slate-900">{{ l.etiqueta }}</strong> concentra
          <strong class="font-semibold text-slate-900">{{ l.porcentaje }}%</strong> de las incidencias
        </p>
      }
      <div class="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
        @for (s of series(); track s.nombre) {
          <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-[3px]" [style.background]="s.color"></span>{{ s.nombre }}</span>
        }
      </div>
    </div>

    <ol class="lista-viva space-y-1" [attr.aria-label]="titulo()">
      @for (f of filas(); track f.etiqueta; let i = $index) {
        <li
          class="group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-xl px-2.5 py-2 outline-none transition-[background-color,opacity] duration-150 focus-visible:ring-2 focus-visible:ring-indigo-500 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_3.5rem]"
          [class.bg-slate-500/[0.07]]="activa() === i"
          [style.opacity]="activa() === null || activa() === i ? 1 : 0.55"
          tabindex="0"
          [attr.aria-label]="f.descripcion"
          (mouseenter)="activa.set(i)"
          (mouseleave)="activa.set(null)"
          (focus)="activa.set(i)"
          (blur)="activa.set(null)"
        >
          <span class="flex min-w-0 items-center gap-2.5">
            <span class="w-4 shrink-0 text-right text-[11.5px] text-slate-400 tabular-nums">{{ i + 1 }}</span>
            <span class="truncate text-[13px] font-medium text-slate-700" [title]="f.etiqueta">{{ f.etiqueta }}</span>
          </span>

          <!-- Pista + segmentos -->
          <div class="relative order-last col-span-2 h-3 rounded-full bg-slate-500/10 ring-1 ring-slate-300/25 ring-inset sm:order-none sm:col-span-1">
            <div class="crecer-x flex h-full gap-[2px] overflow-hidden rounded-full transition-[width] duration-700 ease-out" [style.width.%]="f.ancho" [style.animation-delay.ms]="250 + i * 90">
              @for (v of f.valores; track $index; let s = $index) {
                @if (v > 0) {
                  <span
                    class="h-full basis-0 shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]"
                    [style.flex-grow]="v"
                    [style.background]="'linear-gradient(90deg, color-mix(in oklab, ' + series()[s].color + ' 70%, transparent), ' + series()[s].color + ')'"
                  ></span>
                }
              }
            </div>
            <!-- Resplandor bajo la barra -->
            <div
              class="crecer-x pointer-events-none absolute inset-y-0 left-0 -z-10 rounded-full blur-md transition-opacity"
              [style.animation-delay.ms]="250 + i * 90"
              [style.width.%]="f.ancho"
              [style.background]="series()[0].color"
              [style.opacity]="activa() === i ? 0.45 : 0.18"
              aria-hidden="true"
            ></div>

            @if (activa() === i) {
              <div class="tooltip-grafico bottom-full mb-2.5 -translate-x-1/2 animate-fade-in" [style.left.%]="clamp(f.ancho)">
                <p class="mb-1.5 font-semibold text-slate-900">{{ f.etiqueta }}</p>
                @for (s of series(); track s.nombre; let k = $index) {
                  <p class="flex items-center gap-2">
                    <span class="size-2 rounded-[2px]" [style.background]="s.color"></span>
                    <span class="flex-1">{{ s.nombre }}</span>
                    <strong class="font-semibold text-slate-900 tabular-nums">{{ f.valores[k] }}</strong>
                  </p>
                }
                <p class="mt-1.5 flex justify-between gap-4 border-t border-slate-300/50 pt-1.5">
                  <span>Del total</span><strong class="font-semibold text-slate-900 tabular-nums">{{ f.porcentaje }}%</strong>
                </p>
              </div>
            }
          </div>

          <span class="cifra text-right text-[17px] leading-none font-semibold text-slate-900" [appContar]="f.total"></span>
        </li>
      }
    </ol>
  `,
})
export class RankingBarrasComponent {
  readonly grupos = input.required<GrupoBarras[]>();
  readonly series = input.required<SerieBarras[]>();
  readonly titulo = input('');

  readonly activa = signal<number | null>(null);

  readonly filas = computed(() => {
    const totales = this.grupos().map((g) => g.valores.reduce((a, b) => a + b, 0));
    const max = Math.max(1, ...totales);
    const suma = totales.reduce((a, b) => a + b, 0) || 1;
    return this.grupos()
      .map((g, i) => ({
        ...g,
        total: totales[i],
        ancho: totales[i] ? Math.max(4, (totales[i] / max) * 100) : 0,
        porcentaje: Math.round((totales[i] / suma) * 100),
        descripcion:
          `${g.etiqueta}: ${totales[i]} en total, ` +
          this.series()
            .map((s, k) => `${g.valores[k]} ${s.nombre.toLowerCase()}`)
            .join(', '),
      }))
      .sort((a, b) => b.total - a.total);
  });

  /** Categoría con más registros, solo si destaca sobre la segunda. */
  readonly lider = computed(() => {
    const [a, b] = this.filas();
    return a && a.total > (b?.total ?? 0) ? a : null;
  });

  /** Mantiene el tooltip dentro de la pista. */
  clamp(ancho: number): number {
    return Math.min(85, Math.max(15, ancho));
  }
}
