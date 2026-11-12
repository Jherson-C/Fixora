import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';

/**
 * Marca el elemento con `data-visible` la primera vez que entra en pantalla.
 * styles.css mantiene en pausa las animaciones de dibujo de los gráficos
 * (crecer, revelar, barrido) hasta entonces, para que no ocurran fuera de vista.
 * Se usa como hostDirective en los componentes de gráficos.
 */
@Directive({ selector: '[appAlVer]', host: { 'data-al-ver': '' } })
export class AlVerDirective {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (typeof IntersectionObserver !== 'function') {
      el.setAttribute('data-visible', '');
      return;
    }
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          el.setAttribute('data-visible', '');
          observador.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observador.observe(el);
    inject(DestroyRef).onDestroy(() => observador.disconnect());
  }
}
