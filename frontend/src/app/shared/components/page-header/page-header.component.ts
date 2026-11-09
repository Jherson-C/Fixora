import { Component, input } from '@angular/core';

/**
 * Cabecera "hero" de cada vista: superficie con lavado de marca, retícula
 * difuminada y el cubo del logo como marca de agua.
 */
@Component({
  selector: 'app-page-header',
  host: { class: 'block' },
  template: `
    <header class="card relative mb-6 animate-aparecer overflow-hidden px-6 py-6 sm:px-7">
      <!-- Decoración -->
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-indigo-50/90 via-superficie to-violet-50/70" aria-hidden="true"></div>
      <div class="reticula pointer-events-none absolute inset-0" aria-hidden="true"></div>
      <div class="pointer-events-none absolute -top-20 right-24 size-56 rounded-full bg-indigo-400/20 blur-3xl" aria-hidden="true"></div>
      <svg class="pointer-events-none absolute -right-6 -bottom-10 hidden size-44 opacity-[0.09] md:block" viewBox="0 0 64 64" aria-hidden="true">
        <polygon points="32,4 56,18 32,32 8,18" fill="#6366f1" />
        <polygon points="8,18 32,32 32,60 8,46" fill="#4f46e5" />
        <polygon points="56,18 56,46 32,60 32,32" fill="#312e81" />
      </svg>

      <div class="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div class="min-w-0">
          @if (seccion()) {
            <p class="mb-2 inline-flex items-center gap-2 rounded-full bg-superficie/80 px-2.5 py-1 text-[11px] font-bold tracking-widest text-indigo-700 uppercase ring-1 ring-indigo-200/70 backdrop-blur">
              <span class="size-1.5 rounded-full bg-nucleo shadow-[0_0_0_3px_rgb(34_197_94/0.2)]"></span>
              {{ seccion() }}
            </p>
          }
          <h1 class="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
            {{ titulo() }}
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
