import { Component, inject, signal } from '@angular/core';
import { TokenStorageService } from '../core/services/token-storage.service';
import { ConfirmDialogComponent } from '../shared/components/confirm-dialog/confirm-dialog.component';
import { borrarBase } from './demo-bd';

/** Franja que identifica la demo y permite volver a los datos de ejemplo. */
@Component({
  selector: 'app-demo-aviso',
  imports: [ConfirmDialogComponent],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-indigo-200 bg-indigo-50 px-4 py-2 text-center text-[12.5px] text-indigo-700">
      <span><strong class="font-semibold">Demo.</strong> Datos de ejemplo; tus cambios se guardan solo en este navegador.</span>
      <button type="button" class="font-semibold underline underline-offset-2" (click)="confirmando.set(true)">Reiniciar demo</button>
    </div>
    <app-confirm-dialog
      [abierto]="confirmando()"
      titulo="Reiniciar demo"
      mensaje="Se borrarán tus cambios y volverán los datos de ejemplo."
      textoConfirmar="Reiniciar"
      (confirmar)="reiniciar()"
      (cancelar)="confirmando.set(false)"
    />
  `,
})
export class DemoAvisoComponent {
  private readonly almacen = inject(TokenStorageService);
  readonly confirmando = signal(false);

  reiniciar(): void {
    borrarBase();
    // La cuenta en uso pudo crearse en la demo y ya no existir: se vuelve a elegir rol.
    this.almacen.limpiar();
    location.assign('/login');
  }
}
