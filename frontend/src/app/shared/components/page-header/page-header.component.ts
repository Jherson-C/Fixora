import { Component, input } from '@angular/core';
import { TextoAnimadoComponent } from '../texto-animado/texto-animado.component';

/**
 * Cabecera de cada vista: panel de vidrio con un resplandor de marca y el
 * cubo del logo como marca de agua. El título se escribe letra a letra.
 */
@Component({
  selector: 'app-page-header',
  imports: [TextoAnimadoComponent],
  host: { class: 'block' },
  template: `
    <header class="card mb-6 overflow-hidden px-6 py-6 sm:px-7">
      <!-- Decoración (detrás del vidrio) -->
      <div class="pointer-events-none absolute -top-24 right-[18%] -z-10 size-64 rounded-full bg-indigo-500/30 blur-3xl" aria-hidden="true"></div>
      <div class="pointer-events-none absolute -bottom-28 left-[8%] -z-10 size-56 rounded-full bg-violet-500/15 blur-3xl" aria-hidden="true"></div>
      <svg class="flotar pointer-events-none absolute -right-6 -bottom-12 hidden size-48 opacity-[0.08] md:block" viewBox="0 0 64 64" aria-hidden="true">
        <polygon points="32,4 56,18 32,32 8,18" fill="#818cf8" />
        <polygon points="8,18 32,32 32,60 8,46" fill="#6366f1" />
        <polygon points="56,18 56,46 32,60 32,32" fill="#4338ca" />
      </svg>

      <div class="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div class="min-w-0">
          @if (seccion()) {
            <p class="mb-2 inline-flex items-center gap-2 text-[12.5px] font-semibold text-indigo-600">
              <span class="size-1.5 rounded-full bg-nucleo shadow-[0_0_0_3px_rgb(34_197_94/0.2)]"></span>
              {{ seccion() }}
            </p>
          }
          <h1 class="flex items-center gap-2.5 text-2xl font-semibold text-slate-900 sm:text-[30px] sm:leading-tight">
            <app-texto-animado [texto]="titulo()" />
            <ng-content select="[titulo-extra]" />
          </h1>
          @if (subtitulo()) {
            <p class="mt-1.5 max-w-3xl text-sm text-slate-500">{{ subtitulo() }}</p>
          }
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <ng-content />
        </div>
      </div>
    </header>
  `,
})
export class PageHeaderComponent {
  readonly titulo = input.required<string>();
  readonly subtitulo = input('');
  readonly seccion = input('');
}
