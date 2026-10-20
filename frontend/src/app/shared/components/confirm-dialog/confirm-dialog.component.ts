import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  host: {
    '(document:keydown.escape)': 'alPresionarEscape()',
  },
  template: `
    @if (abierto()) {
      <div class="modal-backdrop fade show"></div>
      <div
        class="modal fade show d-block"
        tabindex="-1"
        role="alertdialog"
        aria-modal="true"
        [attr.aria-label]="titulo()"
        (click)="onBackdrop($event)"
      >
        <div #dialogo class="modal-dialog modal-dialog-centered" tabindex="-1">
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

  private readonly dialogo = viewChild<ElementRef<HTMLDivElement>>('dialogo');

  constructor() {
    effect(() => {
      if (this.abierto()) {
        this.dialogo()?.nativeElement.focus();
      }
    });
  }

  onBackdrop(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) {
      this.cancelar.emit();
    }
  }

  alPresionarEscape(): void {
    if (this.abierto()) {
      this.cancelar.emit();
    }
  }
}
