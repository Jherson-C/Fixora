import { Component, computed, input, signal } from '@angular/core';
import { AlVerDirective } from '../../directives/al-ver.directive';
import { curvaMonotona, escalaRedonda } from './escala';

export interface PuntoArea {
  etiqueta: string;
  valor: number;
  /** Líneas extra del tooltip (desglose del valor). */
  detalle?: string[];
}

/**
 * Serie temporal única como área suave. El hover muestra una guía vertical,
 * un marcador y un tooltip con el valor del punto más cercano.
 * El degradado del área se hace con una máscara CSS (sin ids de SVG, que
 * fallan con <base href> en algunos navegadores).
 */
@Component({
  hostDirectives: [AlVerDirective],
  selector: 'app-area',
  host: { class: 'block' },
  template: `
    <div class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
      <div class="relative w-6" [style.height.px]="alto()" aria-hidden="true">
        @for (m of escala().marcas; track m) {
          <span class="absolute right-0 translate-y-1/2 text-[11px] text-slate-400 tabular-nums" [style.bottom.%]="(m / escala().max) * 100">{{ m }}</span>
        }
      </div>

      <div class="relative" [style.height.px]="alto()" role="img" [attr.aria-label]="descripcion()">
        @for (m of escala().marcas; track m) {
          <span
            class="pointer-events-none absolute inset-x-0 border-t"
            [class]="m === 0 ? 'border-slate-300' : 'border-dashed border-slate-300/45'"
            [style.bottom.%]="(m / escala().max) * 100"
          ></span>
        }

        <!-- Área (con máscara de degradado) -->
        <svg
          class="revelar-x absolute inset-0 size-full overflow-visible [mask-image:linear-gradient(to_bottom,#000_0%,rgb(0_0_0/0.45)_55%,transparent_100%)]"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path class="trazo-vivo" [attr.d]="trazo().area" [style.d]="trazo().cssArea" [attr.fill]="color()" fill-opacity="0.32" />
        </svg>
        <!-- Línea -->
        <svg class="revelar-x absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path
            [attr.d]="trazo().linea"
            [style.d]="trazo().cssLinea"
            fill="none"
            [attr.stroke]="color()"
            stroke-width="2.25"
            stroke-linecap="round"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
            class="trazo-vivo drop-shadow-[0_4px_10px_rgb(99_102_241/0.45)]"
          />
        </svg>

        <!-- Punto de "hoy": aparece cuando la línea termina de dibujarse -->
        @if (trazo().puntos.length > 1) {
          @let u = trazo().puntos[trazo().puntos.length - 1];
          <span
            class="pointer-events-none absolute size-2.5 -translate-x-1/2 translate-y-1/2 transition-[bottom,opacity] duration-700"
            [style.opacity]="activo() === null ? 1 : 0"
            [style.left.%]="u.x"
            [style.bottom.%]="100 - u.y"
          ><span class="punto-final block size-full rounded-full ring-2 ring-[var(--color-superficie)]" [style.background]="color()"></span></span>
        }

        @if (activo() !== null) {
          @let p = trazo().puntos[activo()!];
          <span class="pointer-events-none absolute top-0 bottom-0 w-px bg-slate-400/60" [style.left.%]="p.x"></span>
          <span
            class="pointer-events-none absolute size-3 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-[var(--color-superficie)]"
            [style.left.%]="p.x"
            [style.bottom.%]="100 - p.y"
            [style.background]="color()"
          ></span>
          <div class="tooltip-grafico top-0 animate-fade-in" [style.left.%]="p.x" [class]="alineacion(activo()!)">
            <p class="font-semibold text-slate-900">{{ p.etiqueta }}</p>
            <p class="mt-0.5 flex items-center gap-2">
              <span class="size-2 rounded-full" [style.background]="color()"></span>
              <span class="flex-1">{{ nombre() }}</span>
              <strong class="font-semibold text-slate-900 tabular-nums">{{ p.valor }}</strong>
            </p>
            @for (d of p.detalle ?? []; track d) {
              <p class="mt-0.5 pl-4 text-[11.5px] text-slate-500">{{ d }}</p>
            }
          </div>
        }

        <!-- Zonas de hover: una franja por punto -->
        <div class="absolute inset-0 flex">
          @for (p of trazo().puntos; track $index; let i = $index) {
            <span class="h-full flex-1" (mouseenter)="activo.set(i)" (mouseleave)="activo.set(null)"></span>
          }
        </div>
      </div>

      <span></span>
      <div class="relative mt-2.5 h-4" aria-hidden="true">
        @for (p of etiquetasX(); track p.x) {
          <span class="absolute text-[11.5px] whitespace-nowrap text-slate-500" [style.left.%]="p.x" [class]="p.clase">{{ p.etiqueta }}</span>
        }
      </div>
    </div>
  `,
})
export class AreaComponent {
  readonly puntos = input.required<PuntoArea[]>();
  readonly nombre = input('Valor');
  readonly color = input('var(--color-serie-1)');
  readonly alto = input(200);

  readonly activo = signal<number | null>(null);

  readonly escala = computed(() => escalaRedonda(Math.max(0, ...this.puntos().map((p) => p.valor))));

  readonly trazo = computed(() => {
    const lista = this.puntos();
    const max = this.escala().max || 1;
    const n = lista.length;
    const puntos = lista.map((p, i) => ({
      ...p,
      x: n > 1 ? (i / (n - 1)) * 100 : 50,
      y: 100 - (p.valor / max) * 100,
    }));
    const linea = curvaMonotona(puntos.map((p) => [p.x, p.y]));
    const area = puntos.length ? `${linea} L100,100 L0,100 Z` : '';
    // La propiedad CSS `d` permite que la curva se transforme al cambiar los datos
    // (mismo número de puntos); donde no existe, manda el atributo.
    return { puntos, linea, area, cssLinea: `path("${linea}")`, cssArea: `path("${area}")` };
  });

  /** ~5 etiquetas repartidas en el eje X; la primera y la última se alinean al borde. */
  readonly etiquetasX = computed(() => {
    const pts = this.trazo().puntos;
    if (!pts.length) {
      return [];
    }
    const paso = Math.max(1, Math.ceil((pts.length - 1) / 4));
    const indices = new Set<number>();
    for (let i = 0; i < pts.length; i += paso) {
      indices.add(i);
    }
    indices.add(pts.length - 1);
    return [...indices].map((i) => ({
      x: pts[i].x,
      etiqueta: pts[i].etiqueta,
      clase: i === 0 ? '' : i === pts.length - 1 ? '-translate-x-full' : '-translate-x-1/2',
    }));
  });

  readonly descripcion = computed(
    () => `${this.nombre()}: ` + this.puntos().map((p) => `${p.etiqueta} ${p.valor}`).join(', '),
  );

  alineacion(i: number): string {
    const x = this.trazo().puntos[i]?.x ?? 50;
    return x > 70 ? '-translate-x-[calc(100%+12px)]' : 'translate-x-3';
  }
}
