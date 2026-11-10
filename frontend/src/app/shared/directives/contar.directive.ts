import { DestroyRef, Directive, ElementRef, effect, inject, input } from '@angular/core';

/** Valores que se pueden animar: un número, o un entero seguido de unidad sin más cifras ("55 min"). */
const CON_UNIDAD = /^(\d+)(\s*[^\d]+)$/;

/**
 * Anima una cifra desde su valor anterior (o 0) hasta el nuevo.
 *   <span [appContar]="total()"></span>
 * Si el valor no es numérico (p. ej. "1 h 30 min" o "S/ 329,90"), lo muestra tal cual.
 * Respeta prefers-reduced-motion.
 */
@Directive({ selector: '[appContar]' })
export class ContarDirective {
  readonly appContar = input.required<string | number | null | undefined>();
  readonly duracion = input(900);

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private actual = 0;
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));

    effect(() => {
      const valor = this.appContar();
      cancelAnimationFrame(this.frame);

      let destino: number;
      let unidad = '';
      if (typeof valor === 'number' && Number.isFinite(valor)) {
        destino = valor;
      } else {
        const m = typeof valor === 'string' ? CON_UNIDAD.exec(valor) : null;
        if (!m) {
          this.pintar(valor ?? '');
          return;
        }
        destino = Number(m[1]);
        unidad = m[2];
      }

      const reducir = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const decimales = Number.isInteger(destino) ? 0 : 1;
      const desde = this.actual;
      if (reducir || typeof requestAnimationFrame !== 'function' || desde === destino) {
        this.actual = destino;
        this.pintar(destino.toFixed(decimales) + unidad);
        return;
      }

      const inicio = performance.now();
      const paso = (ahora: number) => {
        const t = Math.min(1, (ahora - inicio) / this.duracion());
        const suave = 1 - Math.pow(1 - t, 3);
        const v = desde + (destino - desde) * suave;
        this.pintar(v.toFixed(decimales) + unidad);
        if (t < 1) {
          this.frame = requestAnimationFrame(paso);
        } else {
          this.actual = destino;
        }
      };
      this.frame = requestAnimationFrame(paso);
    });
  }

  private pintar(texto: string | number): void {
    this.el.nativeElement.textContent = String(texto);
  }
}
