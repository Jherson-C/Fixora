import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-estado-badge',
  template: `<span class="badge rounded-pill" [class]="clase()">{{ etiqueta() }}</span>`,
})
export class EstadoBadgeComponent {
  readonly estado = input<string>('');

  readonly etiqueta = computed(() => {
    const valor = (this.estado() || '').replaceAll('_', ' ').trim();
    return valor || '—';
  });

  readonly clase = computed(() => {
    const estado = (this.estado() || '').toUpperCase();

    if (['RESUELTA', 'RESUELTO', 'COMPLETADO', 'ACTIVO'].includes(estado)) {
      return 'text-bg-success';
    }
    if (['EN_PROGRESO', 'EN_EJECUCION', 'MANTENIMIENTO'].includes(estado)) {
      return 'text-bg-info';
    }
    if (['PENDIENTE', 'PROGRAMADO'].includes(estado)) {
      return 'text-bg-warning';
    }
    if (['ABIERTA', 'ABIERTO', 'CRITICO', 'CANCELADO', 'INACTIVO'].includes(estado)) {
      return 'text-bg-danger';
    }
    if (['CERRADA', 'CERRADO'].includes(estado)) {
      return 'text-bg-secondary';
    }
    return 'text-bg-secondary';
  });
}
