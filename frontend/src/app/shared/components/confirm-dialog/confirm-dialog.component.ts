import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (abierto()) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1" (click)="onBackdrop($event)">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header border-0 pb-0">
              <h5 class="modal-title">{{ titulo() }}</h5>
              <button
                type="button"
                class="btn-close"
                aria-label="Cerrar"
                (click)="cancelar.emit()"
              ></button>
            </div>
            <div class="modal-body pt-2">
              <p class="mb-0">{{ mensaje() }}</p>
            </div>
            <div class="modal-footer border-0 pt-0">
              <button type="button" class="btn btn-light" (click)="cancelar.emit()">
                Cancelar
              </button>
              <button type="button" class="btn btn-danger" (click)="confirmar.emit()">
                {{ textoConfirmar() }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  readonly abierto = input(false);
  readonly titulo = input('Confirmar eliminación');
  readonly mensaje = input('¿Estás seguro de que deseas eliminar este registro?');
  readonly textoConfirmar = input('Eliminar');
  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  onBackdrop(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) {
      this.cancelar.emit();
    }
  }
}
