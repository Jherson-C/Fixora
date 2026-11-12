import { Component, computed, input } from '@angular/core';

/**
 * Texto que se escribe letra a letra con un cursor que avanza (estilos en
 * styles.css, `.titulo-animado`). Al cambiar el texto, la animación se repite.
 * Los lectores de pantalla reciben el texto completo de una vez.
 *   <h1><app-texto-animado [texto]="titulo()" /></h1>
 */
@Component({
  selector: 'app-texto-animado',
  host: { class: 'contents' },
  template: `
    <span class="sr-only">{{ texto() }}</span>
    @for (t of [texto()]; track t) {
      <span
        class="titulo-animado"
        [class.sin-cursor]="!cursor()"
        [style.--paso]="paso() + 'ms'"
        [style.--inicio]="inicio() + 'ms'"
        aria-hidden="true"
      >
        @for (palabra of palabras(); track $index; let ultima = $last) {
          <span class="palabra">
            @for (l of palabra; track $index; let ultimaLetra = $last) {
              <span class="letra" [class.ultima]="ultima && ultimaLetra" [style.--i]="l.i">{{ l.c }}</span>
            }
          </span>
          @if (!ultima) {
            {{ ' ' }}
          }
        }
      </span>
    }
  `,
})
export class TextoAnimadoComponent {
  readonly texto = input.required<string>();
  /** Milisegundos entre letras. */
  readonly paso = input(55);
  /** Retraso antes de la primera letra. */
  readonly inicio = input(280);
  readonly cursor = input(true);

  /** Letras agrupadas por palabra (el texto no se parte a mitad de palabra), con su orden global. */
  readonly palabras = computed(() => {
    let i = 0;
    return this.texto()
      .split(/\s+/)
      .filter(Boolean)
      .map((palabra) => [...palabra].map((c) => ({ c, i: i++ })));
  });
}
