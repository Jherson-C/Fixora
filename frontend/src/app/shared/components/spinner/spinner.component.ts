import { Component, input } from '@angular/core';

/** Estado de carga con esqueletos (KPI + tabla) para evitar saltos de layout. */
@Component({
  selector: 'app-spinner',
  template: `
    @if (cargando()) {
      <div aria-busy="true" [attr.aria-label]="mensaje()">
        @if (kpis()) {
          <div class="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            @for (i of [1, 2, 3, 4]; track i) {
              <div class="card animate-pulse space-y-3 p-5">
                <div class="h-3 w-1/2 rounded bg-slate-200"></div>
                <div class="h-7 w-2/5 rounded bg-slate-200"></div>
                <div class="h-2.5 w-3/4 rounded bg-slate-100"></div>
              </div>
            }
          </div>
        }
        <div class="card animate-pulse overflow-hidden">
          <div class="border-b border-slate-300/40 p-4"><div class="h-9 w-80 max-w-full rounded-lg bg-slate-200"></div></div>
          @for (i of [1, 2, 3, 4, 5]; track i) {
            <div class="flex items-center gap-4 border-b border-slate-300/30 px-5 py-4 last:border-0">
              <div class="h-6 w-20 rounded-md bg-slate-200"></div>
              <div class="flex-1 space-y-2">
                <div class="h-3 w-2/5 rounded bg-slate-200"></div>
                <div class="h-2.5 w-3/5 rounded bg-slate-100"></div>
              </div>
              <div class="hidden h-6 w-24 rounded-full bg-slate-200 md:block"></div>
            </div>
          }
        </div>
        <span class="sr-only">{{ mensaje() }}</span>
      </div>
    }
  `,
})
export class SpinnerComponent {
  readonly cargando = input(false);
  readonly kpis = input(true);
  readonly mensaje = input('Cargando información...');
}
