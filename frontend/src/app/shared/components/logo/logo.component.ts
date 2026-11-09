import { Component, computed, input } from '@angular/core';

/**
 * Logotipo FIXORA · "Núcleo operativo".
 * Cubo isométrico (activo de infraestructura) con un núcleo verde (estado operativo).
 *  - variante 'oscuro': para fondos oscuros (anillo navy).
 *  - variante 'claro':  para fondos claros (anillo blanco).
 */
const PALETAS = {
  oscuro: { superior: '#a5b4fc', izquierda: '#6366f1', derecha: '#4338ca', anillo: '#0b1220', nucleo: '#22c55e' },
  claro: { superior: '#818cf8', izquierda: '#4f46e5', derecha: '#312e81', anillo: '#ffffff', nucleo: '#16a34a' },
} as const;

@Component({
  selector: 'app-logo',
  host: { class: 'inline-flex items-center' },
  template: `
    <span class="inline-flex items-center" [class]="conTexto() ? 'gap-3' : ''">
      <svg
        [attr.width]="tamano()"
        [attr.height]="tamano()"
        viewBox="0 0 64 64"
        role="img"
        aria-label="FIXORA"
        class="shrink-0 drop-shadow-[0_6px_14px_rgb(79_70_229/0.35)]"
      >
        <polygon points="32,4 56,18 32,32 8,18" [attr.fill]="p().superior" />
        <polygon points="8,18 32,32 32,60 8,46" [attr.fill]="p().izquierda" />
        <polygon points="56,18 56,46 32,60 32,32" [attr.fill]="p().derecha" />
        <circle cx="31" cy="33" r="9.5" [attr.fill]="p().anillo" />
        <circle cx="31" cy="33" r="5" [attr.fill]="p().nucleo" />
      </svg>
      @if (conTexto()) {
        <span class="leading-none">
          <span class="block font-extrabold tracking-tight" [class]="variante() === 'oscuro' ? 'text-white' : 'text-slate-900'" [style.font-size.px]="tamano() * 0.62">FIXORA</span>
          @if (lema()) {
            <span
              class="mt-1.5 block font-semibold tracking-[0.2em] whitespace-nowrap uppercase"
              [class]="variante() === 'oscuro' ? 'text-slate-400' : 'text-slate-500'"
              [style.font-size.px]="Math.max(8.5, tamano() * 0.2)"
            >Plataforma de operaciones</span>
          }
        </span>
      }
    </span>
  `,
})
export class LogoComponent {
  readonly tamano = input(36);
  readonly variante = input<'oscuro' | 'claro'>('oscuro');
  readonly conTexto = input(false);
  readonly lema = input(true);

  readonly Math = Math;
  readonly p = computed(() => PALETAS[this.variante()]);
}
