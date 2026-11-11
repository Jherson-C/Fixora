import { Component, computed, input, signal } from '@angular/core';
import { AlVerDirective } from '../../directives/al-ver.directive';
import { escalaRedonda } from './escala';

export interface SerieBarras {
  nombre: string;
  /** Color CSS de la serie. */
  color: string;
}

export interface GrupoBarras {
  etiqueta: string;
  /** Un valor por serie, en el mismo orden que `series`. */
  valores: number[];
}

/**
 * Barras verticales apiladas. La primera serie queda junto a la línea base.
 * Cada columna completa es zona de hover/foco y abre un tooltip con el desglose.
 */
@Component({
  hostDirectives: [AlVerDirective],
  selector: 'app-barras',
  host: { class: 'block' },
  template: `
    @if (series().length > 1) {
      <div class="mb-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
        @for (s of series(); track s.nombre) {
          <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-[3px]" [style.background]="s.color"></span>{{ s.nombre }}</span>
        }
      </div>
    }

    <div class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
      <!-- Eje Y -->
      <div class="relative w-6" [style.height.px]="alto()" aria-hidden="true">
        @for (m of escala().marcas; track m) {
          <span class="absolute right-0 translate-y-1/2 text-[11px] text-slate-400 tabular-nums" [style.bottom.%]="(m / escala().max) * 100">{{ m }}</span>
        }
      </div>

      <!-- Área de trazado -->
      <div class="relative" [style.height.px]="alto()">
        @for (m of escala().marcas; track m) {
          <span
            class="pointer-events-none absolute inset-x-0 border-t"
            [class]="m === 0 ? 'border-slate-300' : 'border-dashed border-slate-300/45'"
            [style.bottom.%]="(m / escala().max) * 100"
          ></span>
        }

        <div class="relative flex h-full items-end gap-2 px-1 sm:gap-3" role="list" [attr.aria-label]="titulo()">
          @for (g of columnas(); track g.etiqueta; let i = $index) {
            <div
              class="group relative flex h-full min-w-0 flex-1 cursor-default flex-col items-center justify-end rounded-lg outline-none focus-visible:bg-slate-500/10"
              role="listitem"
              tabindex="0"
              [attr.aria-label]="g.descripcion"
              (mouseenter)="activa.set(i)"
              (mouseleave)="activa.set(null)"
              (focus)="activa.set(i)"
              (blur)="activa.set(null)"
            >
              <div
                class="crecer-y alto-vivo flex w-full max-w-12 flex-col-reverse gap-[2px] overflow-hidden rounded-t-[5px]"
                [style.animation-delay.ms]="200 + i * 70"
                [style.height.%]="g.alto"
                [style.opacity]="activa() === null || activa() === i ? 1 : 0.45"
              >
                @for (v of g.valores; track $index; let s = $index) {
                  @if (v > 0) {
                    <span
                      class="block w-full shrink-0 basis-0 shadow-[inset_0_1px_0_rgb(255_255_255/0.28)]"
                      [style.flex-grow]="v"
                      [style.background]="series()[s].color"
                    ></span>
                  }
                }
              </div>

              @if (activa() === i) {
                <div class="tooltip-grafico mb-2 animate-fade-in" [style.bottom.%]="g.alto" [class]="posicionTooltip(i)">
                  <p class="mb-1.5 font-semibold text-slate-900">{{ g.etiqueta }}</p>
                  @for (s of series(); track s.nombre; let k = $index) {
                    <p class="flex items-center gap-2">
                      <span class="size-2 rounded-[2px]" [style.background]="s.color"></span>
                      <span class="flex-1">{{ s.nombre }}</span>
                      <strong class="font-semibold text-slate-900 tabular-nums">{{ g.valores[k] }}</strong>
                    </p>
                  }
                  @if (series().length > 1) {
                    <p class="mt-1.5 flex justify-between border-t border-slate-300/50 pt-1.5">
                      <span>Total</span><strong class="font-semibold text-slate-900 tabular-nums">{{ g.total }}</strong>
                    </p>
                  }
                </div>
              }
            </div>
          }
        </div>
      </div>

      <!-- Eje X -->
      <span></span>
      <div class="flex gap-2 px-1 pt-2.5 sm:gap-3" aria-hidden="true">
        @for (g of columnas(); track g.etiqueta) {
          <span class="min-w-0 flex-1 truncate text-center text-[11.5px] text-slate-500" [title]="g.etiqueta">{{ g.etiqueta }}</span>
        }
      </div>
    </div>
  `,
})
export class BarrasComponent {
  readonly grupos = input.required<GrupoBarras[]>();
  readonly series = input.required<SerieBarras[]>();
  readonly titulo = input('');
  readonly alto = input(220);

  readonly activa = signal<number | null>(null);

  readonly escala = computed(() =>
    escalaRedonda(Math.max(0, ...this.grupos().map((g) => g.valores.reduce((a, b) => a + b, 0)))),
  );

  readonly columnas = computed(() => {
    const max = this.escala().max || 1;
    return this.grupos().map((g) => {
      const total = g.valores.reduce((a, b) => a + b, 0);
      return {
        ...g,
        total,
        alto: total ? Math.max(2, (total / max) * 100) : 0,
        descripcion: `${g.etiqueta}: ` + this.series().map((s, i) => `${g.valores[i]} ${s.nombre.toLowerCase()}`).join(', '),
      };
    });
  });

  /** Evita que el tooltip se salga por los bordes en las columnas extremas. */
  posicionTooltip(i: number): string {
    const n = this.columnas().length;
    if (n > 2 && i === 0) {
      return 'left-0';
    }
    if (n > 2 && i === n - 1) {
      return 'right-0';
    }
    return 'left-1/2 -translate-x-1/2';
  }
}
