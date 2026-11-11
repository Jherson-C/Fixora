import { Component, computed, input } from '@angular/core';
import { AlVerDirective } from '../../directives/al-ver.directive';
import { ContarDirective } from '../../directives/contar.directive';


/**
 * Anillo de porcentaje (0–100) con la cifra al centro. `leyenda` explica
 * qué mide el anillo, a su izquierda, para que el % no quede ambiguo.
 */
@Component({
  hostDirectives: [AlVerDirective],
  selector: 'app-medidor',
  imports: [ContarDirective],
  host: { class: 'inline-flex items-center gap-2.5' },
  template: `
    @if (leyenda()) {
      <span class="max-w-16 text-right text-[11px] leading-tight text-slate-500" aria-hidden="true">{{ leyenda() }}</span>
    }
    <div class="relative shrink-0" [style.width.px]="tamano()" [style.height.px]="tamano()" role="img" [attr.aria-label]="etiqueta() + ': ' + valorSeguro() + '%'">
      <div class="barrido size-full"><svg viewBox="0 0 40 40" class="size-full -rotate-90" aria-hidden="true">
        <circle cx="20" cy="20" r="16" fill="none" stroke="var(--color-slate-300)" stroke-opacity="0.45" stroke-width="4" />
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          [attr.stroke]="color()"
          stroke-width="4"
          stroke-linecap="round"
          [attr.stroke-dasharray]="dash()"
          class="transition-[stroke-dasharray] duration-700"
        />
      </svg></div>
      <span class="cifra absolute inset-0 grid place-items-center text-[11.5px] font-semibold text-slate-900" [appContar]="valorSeguro() + '%'"></span>
    </div>
  `,
})
export class MedidorComponent {
  readonly valor = input.required<number>();
  readonly etiqueta = input('');
  readonly leyenda = input('');
  readonly color = input('var(--color-serie-1)');
  readonly tamano = input(52);

  readonly valorSeguro = computed(() => Math.round(Math.min(100, Math.max(0, this.valor() || 0))));
  readonly dash = computed(() => {
    const c = 2 * Math.PI * 16;
    return `${this.valorSeguro() > 0 ? Math.max(0.5, (this.valorSeguro() / 100) * c) : 0} ${c}`;
  });
}
