import { Component, input } from '@angular/core';

@Component({
  selector: 'app-spinner',
  template: `
    @if (cargando()) {
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status" aria-hidden="true"></div>
        <p class="text-muted mt-3 mb-0">{{ mensaje() }}</p>
      </div>
    }
  `,
})
export class SpinnerComponent {
  readonly cargando = input(false);
  readonly mensaje = input('Cargando información...');
}
