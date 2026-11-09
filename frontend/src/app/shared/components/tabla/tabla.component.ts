import { Component, input, output } from '@angular/core';

/**
 * Contenedor reutilizable para listados: tarjeta, buscador, contador de
 * registros y tabla responsiva. El `thead` y el `tbody` se proyectan desde el
 * componente que lo utiliza, de modo que cada módulo conserva sus columnas y
 * acciones sin duplicar el andamiaje visual.
 */
@Component({
  selector: 'app-tabla',
  template: `
    <div class="card border-0 shadow-sm">
      <div
        class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
      >
        @if (buscador()) {
          <input
            type="search"
            class="form-control"
            style="max-width: 22rem"
            [placeholder]="placeholder()"
            [attr.aria-label]="placeholder()"
            [value]="filtro()"
            (input)="alEscribir($event)"
          />
        }
        <span class="badge text-bg-light border" [class.ms-auto]="!buscador()">
          {{ total() }} {{ etiquetaTotal() }}
        </span>
      </div>

      <div class="table-responsive">
        <table class="table align-middle mb-0 fixora-tabla">
          <ng-content></ng-content>
        </table>
      </div>
    </div>
  `,
})
export class TablaComponent {
  readonly filtro = input('');
  readonly total = input(0);
  readonly etiquetaTotal = input('registros');
  readonly placeholder = input('Buscar...');
  readonly buscador = input(true);
  readonly filtroChange = output<string>();

  alEscribir(evento: Event): void {
    this.filtroChange.emit((evento.target as HTMLInputElement).value);
  }
}
