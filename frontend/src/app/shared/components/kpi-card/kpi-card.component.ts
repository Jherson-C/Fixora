import { Component, input } from '@angular/core';

export type Acento = 'azul' | 'verde' | 'ambar' | 'rojo' | 'violeta';

@Component({
  selector: 'app-kpi-card',
  template: `
    <div class="card h-100 border-0 shadow-sm fixora-kpi" [class]="'acento-' + acento()">
      <div class="card-body d-flex justify-content-between align-items-start">
        <div>
          <p class="text-uppercase text-muted small fw-semibold mb-1">{{ etiqueta() }}</p>
          <p class="h3 fw-bold mb-1">{{ valor() }}</p>
          @if (detalle()) {
            <small class="text-muted">{{ detalle() }}</small>
          }
        </div>
        <span class="fixora-kpi-icono" aria-hidden="true">{{ icono() }}</span>
      </div>
    </div>
  `,
})
export class KpiCardComponent {
  readonly etiqueta = input.required<string>();
  readonly valor = input.required<string | number>();
  readonly icono = input<string>('📊');
  readonly detalle = input<string>('');
  readonly acento = input<Acento>('azul');
}
