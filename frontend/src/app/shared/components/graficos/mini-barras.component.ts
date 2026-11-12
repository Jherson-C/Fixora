import { Component, computed, input } from '@angular/core';
import { AlVerDirective } from '../../directives/al-ver.directive';

/**
 * Conteos diarios en miniatura. Para datos discretos y dispersos (muchos
 * días en cero) se lee mejor que una línea, que dibuja picos aislados.
 * La última barra (hoy) va a color pleno; los días sin datos quedan como base.
 */
@Component({
  hostDirectives: [AlVerDirective],
  selector: 'app-mini-barras',
  host: { class: 'block' },
  template: `
    <div class="flex h-full items-end gap-[3px]" role="img" [attr.aria-label]="descripcion()">
      @for (b of barras(); track $index; let ultimo = $last; let i = $index) {
        <span
          class="crecer-y alto-vivo min-h-[3px] flex-1 rounded-t-[2px]"
          [style.animation-delay.ms]="200 + i * 35"
          [style.height.%]="b"
          [style.background]="color()"
          [style.opacity]="ultimo ? 1 : b > 0 ? 0.55 : 0.18"
        ></span>
      }
    </div>
  `,
})
export class MiniBarrasComponent {
  readonly valores = input.required<number[]>();
  readonly color = input('var(--color-serie-1)');
  readonly descripcion = input('Tendencia');

  readonly barras = computed(() => {
    const max = Math.max(1, ...this.valores());
    return this.valores().map((v) => (v / max) * 100);
  });
}
