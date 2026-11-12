import { Component, HostListener, input, output } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-confirm-dialog',
  imports: [IconComponent],
  template: `
    @if (abierto()) {
      <div
        class="fixed inset-0 z-50 flex animate-fade-in items-start justify-center bg-navy-950/45 px-4 pt-[14vh] backdrop-blur-[6px]"
        (click)="onBackdrop($event)"
      >
        <div class="panel-vidrio relative w-full max-w-md animate-pop overflow-hidden rounded-[1.4rem] shadow-2xl ring-1 ring-slate-300/50" role="alertdialog" aria-modal="true">
          <div class="pointer-events-none absolute -top-20 -left-10 size-56 rounded-full bg-red-500/15 blur-3xl" aria-hidden="true"></div>
          <div class="relative flex gap-4 p-6">
            <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600 ring-1 ring-red-100">
              <app-icon nombre="triangulo" [tamano]="21" />
            </span>
            <div class="min-w-0">
              <h2 class="text-lg font-semibold text-slate-900">{{ titulo() }}</h2>
              <p class="mt-1 text-[13.5px] text-slate-600">{{ mensaje() }}</p>
              @if (detalle()) {
                <p class="mt-2 text-[12.5px] text-slate-500">{{ detalle() }}</p>
              }
            </div>
          </div>
          <div class="flex justify-end gap-2 border-t border-slate-300/40 bg-slate-500/5 px-6 py-3.5">
            <button type="button" class="btn btn-secondary" (click)="cancelar.emit()">Cancelar</button>
            <button type="button" class="btn btn-danger" [disabled]="procesando()" (click)="confirmar.emit()">
              @if (procesando()) {
                <span class="spinner"></span>
              } @else {
                <app-icon nombre="eliminar" [tamano]="16" />
              }
              {{ textoConfirmar() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  readonly abierto = input(false);
  readonly procesando = input(false);
  readonly titulo = input('Confirmar eliminación');
  readonly mensaje = input('¿Estás seguro de que deseas eliminar este registro?');
  readonly detalle = input('Esta acción no se puede deshacer.');
  readonly textoConfirmar = input('Eliminar');
  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.abierto()) {
      this.cancelar.emit();
    }
  }

  onBackdrop(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) {
      this.cancelar.emit();
    }
  }
}
