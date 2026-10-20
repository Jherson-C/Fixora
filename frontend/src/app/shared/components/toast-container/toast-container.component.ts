import { Component, inject } from '@angular/core';
import { ToastService, ToastTipo } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  template: `
    <div class="toast-container position-fixed top-0 end-0 p-3" style="z-index: 1090">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="toast show border-0 mb-2 text-white shadow"
          [class]="'bg-' + color(toast.tipo)"
          role="alert"
        >
          <div class="d-flex">
            <div class="toast-body">{{ toast.mensaje }}</div>
            <button
              type="button"
              class="btn-close btn-close-white me-2 m-auto"
              aria-label="Cerrar"
              (click)="toastService.cerrar(toast.id)"
            ></button>
          </div>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  color(tipo: ToastTipo): string {
    switch (tipo) {
      case 'success':
        return 'success';
      case 'error':
        return 'danger';
      case 'warning':
        return 'warning';
      default:
        return 'primary';
    }
  }
}
