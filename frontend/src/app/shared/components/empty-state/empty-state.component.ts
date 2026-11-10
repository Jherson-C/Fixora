import { Component, input } from '@angular/core';
import { IconComponent, NombreIcono } from '../icon/icon.component';

@Component({
  selector: 'app-empty-state',
  imports: [IconComponent],
  template: `
    <div class="flex flex-col items-center justify-center gap-1.5 px-5 text-center" [class]="compacto() ? 'py-7' : 'py-14'">
      <span class="mb-2 grid size-12 place-items-center rounded-xl bg-slate-500/5 text-slate-400 ring-1 ring-slate-300/50">
        <app-icon [nombre]="icono()" [tamano]="22" />
      </span>
      <strong class="text-[14.5px] font-semibold text-slate-900">{{ titulo() }}</strong>
      @if (mensaje()) {
        <p class="max-w-sm text-[13px] text-slate-500">{{ mensaje() }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  readonly titulo = input.required<string>();
  readonly mensaje = input('');
  readonly icono = input<NombreIcono>('vacio');
  readonly compacto = input(false);
}
