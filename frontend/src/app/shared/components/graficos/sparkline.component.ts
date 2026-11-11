import { Component, computed, input } from '@angular/core';
import { AlVerDirective } from '../../directives/al-ver.directive';
import { curvaMonotona } from './escala';

/**
 * Mini tendencia sin ejes para tarjetas de indicador. El último punto se
 * marca para anclar la lectura en "ahora".
 */
@Component({
  hostDirectives: [AlVerDirective],
  selector: 'app-sparkline',
  host: { class: 'block' },
  template: `
    @if (valores().length > 1) {
      <div class="relative h-full w-full" role="img" [attr.aria-label]="descripcion()">
        <svg
          class="revelar-x absolute inset-0 size-full overflow-visible [mask-image:linear-gradient(to_bottom,#000,transparent)]"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path [attr.d]="trazo().area" [attr.fill]="color()" fill-opacity="0.3" />
        </svg>
        <svg class="revelar-x absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path [attr.d]="trazo().linea" fill="none" [attr.stroke]="color()" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
        </svg>
        <span
          class="absolute size-2 translate-x-1/2 translate-y-1/2"
          [style.right.%]="0"
          [style.bottom.%]="100 - trazo().ultimoY"
          ><span class="punto-final block size-full rounded-full ring-2 ring-[var(--color-superficie)]" [style.background]="color()"></span></span>
      </div>
    }
  `,
})
export class SparklineComponent {
  readonly valores = input.required<number[]>();
  readonly color = input('var(--color-serie-1)');
  readonly descripcion = input('Tendencia');

  readonly trazo = computed(() => {
    const v = this.valores();
    const max = Math.max(1, ...v);
    const n = v.length;
    // 8% de margen arriba para que la línea no toque el borde.
    const pts: [number, number][] = v.map((valor, i) => [(i / Math.max(1, n - 1)) * 100, 100 - (valor / max) * 92]);
    const linea = curvaMonotona(pts);
    return { linea, area: `${linea} L100,100 L0,100 Z`, ultimoY: pts[n - 1]?.[1] ?? 100 };
  });
}
