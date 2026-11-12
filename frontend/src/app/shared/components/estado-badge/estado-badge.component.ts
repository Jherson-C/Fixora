import { Component, computed, input } from '@angular/core';
import { metaEstado, tono } from '../../../core/util/constantes';

/** Pastilla de estado. Colores y etiquetas vienen del catálogo central. */
@Component({
  selector: 'app-estado-badge',
  template: `
    <span
      class="badge"
      [class]="clases().badge"
      [class.badge-sm]="pequeno()"
      [title]="meta().descripcion ?? ''"
    >
      <span class="size-1.5 rounded-full" [class]="clases().dot"></span>{{ meta().etiqueta }}
    </span>
  `,
})
export class EstadoBadgeComponent {
  readonly estado = input<string | null | undefined>('');
  readonly pequeno = input(false);

  readonly meta = computed(() => metaEstado(this.estado()));
  readonly clases = computed(() => tono(this.meta().tono));
}
