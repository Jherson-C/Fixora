import { Component, inject } from '@angular/core';
import { ToastService, ToastTipo } from '../../../core/services/toast.service';
import { IconComponent, NombreIcono } from '../icon/icon.component';

const ESTILOS: Record<ToastTipo, { icono: NombreIcono; borde: string; color: string }> = {
  success: { icono: 'check', borde: 'border-l-emerald-500', color: 'text-emerald-600' },
  error: { icono: 'alerta', borde: 'border-l-red-500', color: 'text-red-600' },
  warning: { icono: 'triangulo', borde: 'border-l-amber-500', color: 'text-amber-600' },
  info: { icono: 'info', borde: 'border-l-indigo-500', color: 'text-indigo-600' },
};

@Component({
  selector: 'app-toast-container',
  imports: [IconComponent],
  template: `
    <div class="fixed top-4 right-4 z-[60] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="flex animate-toast items-start gap-2.5 panel-vidrio rounded-xl border border-l-4 border-slate-300/40 py-3 pr-2.5 pl-3.5 text-[13.5px] text-slate-700 shadow-xl"
          [class]="estilo(toast.tipo).borde"
          role="status"
        >
          <app-icon class="mt-px" [class]="estilo(toast.tipo).color" [nombre]="estilo(toast.tipo).icono" />
          <div class="min-w-0 flex-1">{{ toast.mensaje }}</div>
          <button type="button" class="btn-icon -my-1 size-6" aria-label="Cerrar notificación" (click)="toastService.cerrar(toast.id)">
            <app-icon nombre="cerrar" [tamano]="14" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  estilo(tipo: ToastTipo) {
    return ESTILOS[tipo];
  }
}
