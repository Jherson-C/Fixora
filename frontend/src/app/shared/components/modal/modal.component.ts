import { Component, input, output } from '@angular/core';

/** Modal reutilizable basado en las clases de Bootstrap (sin JS de Bootstrap). */
@Component({
  selector: 'app-modal',
  template: `
    @if (abierto()) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1" (click)="onBackdrop($event)">
        <div
          class="modal-dialog modal-dialog-centered modal-dialog-scrollable"
          [class.modal-lg]="grande()"
          [class.modal-xl]="extraGrande()"
        >
          <div class="modal-content">
            <div class="modal-header">
              <div>
                <h5 class="modal-title mb-0">{{ titulo() }}</h5>
                @if (subtitulo()) {
                  <small class="text-muted">{{ subtitulo() }}</small>
                }
              </div>
              <button
                type="button"
                class="btn-close"
                aria-label="Cerrar"
                (click)="cerrar.emit()"
              ></button>
            </div>
            <div class="modal-body">
              <ng-content></ng-content>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
  readonly abierto = input(false);
  readonly titulo = input('');
  readonly subtitulo = input('');
  readonly grande = input(false);
  readonly extraGrande = input(false);
  readonly cerrar = output<void>();

  onBackdrop(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) {
      this.cerrar.emit();
    }
  }
}
