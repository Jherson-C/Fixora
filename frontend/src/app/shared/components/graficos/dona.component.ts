import { Component, computed, input, signal } from '@angular/core';
import { AlVerDirective } from '../../directives/al-ver.directive';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ContarDirective } from '../../directives/contar.directive';


export interface SegmentoDona {
  etiqueta: string;
  valor: number;
  /** Color CSS (p. ej. COLOR_TONO.rojo). */
  color: string;
  /** Si se indica, el elemento de la leyenda enlaza a esta ruta. */
  ruta?: string;
  params?: Record<string, string | number>;
}

const RADIO = 48;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;
/** Separación entre segmentos (en unidades del viewBox ≈ 2px en pantalla). */
const HUECO = 2.2;

/**
 * Gráfico de dona con leyenda. Al pasar sobre un segmento o su fila de la
 * leyenda, el centro muestra su valor; en reposo muestra el total.
 */
@Component({
  hostDirectives: [AlVerDirective],
  selector: 'app-dona',
  imports: [RouterLink, NgTemplateOutlet, ContarDirective],
  host: { class: 'block' },
  template: `
    <div class="flex flex-col items-center gap-5 sm:flex-row sm:items-center xl:flex-col">
      <div class="relative shrink-0" [style.width.px]="tamano()" [style.height.px]="tamano()">
        <div class="barrido size-full"><svg viewBox="0 0 120 120" class="size-full -rotate-90" role="img" [attr.aria-label]="descripcion()">
          <circle cx="60" cy="60" [attr.r]="radio" fill="none" stroke="var(--color-slate-200)" stroke-opacity="0.5" stroke-width="13" />
          @for (s of arcos(); track s.etiqueta; let i = $index) {
            <circle
              cx="60"
              cy="60"
              [attr.r]="radio"
              fill="none"
              [attr.stroke]="s.color"
              [style.stroke-dasharray]="s.dash"
              [style.stroke-dashoffset]="s.offset"
              class="cursor-pointer transition-[opacity,stroke-width,stroke-dasharray,stroke-dashoffset] duration-700 ease-[cubic-bezier(0.2,0.75,0.2,1)]"
              [attr.stroke-width]="activo() === i ? 15.5 : 13"
              [style.opacity]="activo() === null || activo() === i ? 1 : 0.3"
              (mouseenter)="activo.set(i)"
              (mouseleave)="activo.set(null)"
            />
          }
        </svg></div>
        <div class="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <strong class="cifra block text-[28px] leading-none font-semibold text-slate-900" [appContar]="centro().valor" [duracion]="500"></strong>
            <span class="mt-1 block max-w-24 text-[11.5px] leading-tight text-slate-500">{{ centro().etiqueta }}</span>
          </div>
        </div>
      </div>

      <ul class="lista-viva w-full min-w-0 space-y-1">
        @for (s of arcos(); track s.etiqueta; let i = $index) {
          <li>
            @if (s.ruta) {
              <a
                [routerLink]="s.ruta"
                [queryParams]="s.params"
                class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] transition-colors"
                [class.bg-slate-500/10]="activo() === i"
                (mouseenter)="activo.set(i)"
                (mouseleave)="activo.set(null)"
                (focus)="activo.set(i)"
                (blur)="activo.set(null)"
              >
                <ng-container *ngTemplateOutlet="fila; context: { $implicit: s }" />
              </a>
            } @else {
              <div
                class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px]"
                [class.bg-slate-500/10]="activo() === i"
                (mouseenter)="activo.set(i)"
                (mouseleave)="activo.set(null)"
              >
                <ng-container *ngTemplateOutlet="fila; context: { $implicit: s }" />
              </div>
            }
          </li>
        }
      </ul>
    </div>

    <ng-template #fila let-s>
      <span class="size-2.5 shrink-0 rounded-[3px]" [style.background]="s.color"></span>
      <span class="min-w-0 flex-1 truncate text-slate-600">{{ s.etiqueta }}</span>
      <strong class="font-semibold text-slate-900 tabular-nums">{{ s.valor }}</strong>
      <span class="w-10 text-right text-xs text-slate-500 tabular-nums">{{ s.porcentaje }}%</span>
    </ng-template>
  `,
})
export class DonaComponent {
  readonly segmentos = input.required<SegmentoDona[]>();
  readonly etiquetaTotal = input('en total');
  readonly tamano = input(168);

  readonly radio = RADIO;
  readonly activo = signal<number | null>(null);

  private readonly total = computed(() => this.segmentos().reduce((t, s) => t + s.valor, 0));

  readonly arcos = computed(() => {
    const total = this.total() || 1;
    const segs = this.segmentos().filter((s) => s.valor > 0);
    const hueco = segs.length > 1 ? HUECO : 0;
    let inicio = 0;
    return segs.map((s) => {
      const largo = (s.valor / total) * CIRCUNFERENCIA;
      const arco = {
        ...s,
        porcentaje: Math.round((s.valor / total) * 100),
        dash: `${Math.max(largo - hueco, 0.01)} ${CIRCUNFERENCIA}`,
        offset: -inicio,
      };
      inicio += largo;
      return arco;
    });
  });

  readonly centro = computed(() => {
    const i = this.activo();
    const s = i !== null ? this.arcos()[i] : null;
    return s ? { valor: s.valor, etiqueta: s.etiqueta } : { valor: this.total(), etiqueta: this.etiquetaTotal() };
  });

  readonly descripcion = computed(() =>
    this.arcos()
      .map((s) => `${s.etiqueta}: ${s.valor}`)
      .join(', '),
  );
}
