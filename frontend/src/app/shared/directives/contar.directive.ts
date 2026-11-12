import { DestroyRef, Directive, ElementRef, effect, inject, input } from '@angular/core';

/** Texto de un número: enteros sin decimales (con miles desde 10 000), el resto con uno. */
export function textoNumero(valor: number): string {
  if (!Number.isInteger(valor)) {
    return valor.toFixed(1);
  }
  return Math.abs(valor) >= 10000 ? valor.toLocaleString('en-US') : String(valor);
}

/** Forma del texto: los dígitos se marcan con "#". Si no cambia, las columnas se reutilizan. */
function forma(texto: string): string {
  return texto.replace(/\d/g, '#');
}

const VUELTA = 10; // Cada rodillo tiene dos vueltas (0–9, 0–9): al entrar gira una completa.

/**
 * Contador de rodillos: cada dígito es una cinta 0–9 que gira hasta su valor,
 * con desenfoque de movimiento. Sirve para cualquier texto con cifras
 * ("S/ 1.329,90", "85%", "1 h 30 min"): solo ruedan los dígitos.
 *   <span [appContar]="total()"></span>
 * Empieza a rodar cuando la cifra entra en pantalla. Con prefers-reduced-motion
 * la regla global de styles.css anula la transición y el valor aparece directo.
 */
@Directive({ selector: '[appContar]' })
export class ContarDirective {
  readonly appContar = input.required<string | number | null | undefined>();
  /** Duración del giro en ms. */
  readonly duracion = input(1400);

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private formaActual: string | null = null;
  private visto = false;
  private observador: IntersectionObserver | null = null;

  constructor() {
    const host = this.el.nativeElement;
    if (typeof IntersectionObserver === 'function') {
      this.observador = new IntersectionObserver((entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          this.visto = true;
          this.observador?.disconnect();
          this.rodar();
        }
      });
      this.observador.observe(host);
    } else {
      this.visto = true;
    }
    inject(DestroyRef).onDestroy(() => this.observador?.disconnect());

    effect(() => {
      const valor = this.appContar();
      const texto =
        typeof valor === 'number' && Number.isFinite(valor) ? textoNumero(valor) : String(valor ?? '');
      this.pintar(texto);
    });
  }

  private pintar(texto: string): void {
    const host = this.el.nativeElement;
    if (!/\d/.test(texto)) {
      this.formaActual = null;
      host.textContent = texto;
      return;
    }

    if (forma(texto) !== this.formaActual) {
      this.construir(texto);
      this.formaActual = forma(texto);
    } else {
      host.querySelector('.sr-only')!.textContent = texto;
    }

    // Apunta cada rodillo a su dígito (la segunda vuelta, para que siempre gire).
    const columnas = host.querySelectorAll<HTMLElement>('.odo-col');
    const digitos = texto.match(/\d/g)!;
    columnas.forEach((col, i) => {
      col.dataset['objetivo'] = String(VUELTA + Number(digitos[i]));
      col.querySelector('.odo-fantasma')!.textContent = digitos[i];
    });
    if (this.visto) {
      this.rodar();
    }
  }

  /** Crea el lector accesible y una columna por dígito, todas en 0. */
  private construir(texto: string): void {
    const host = this.el.nativeElement;
    host.textContent = '';

    const lector = document.createElement('span');
    lector.className = 'sr-only';
    lector.textContent = texto;

    const visual = document.createElement('span');
    visual.className = 'odometro';
    visual.setAttribute('aria-hidden', 'true');
    visual.style.setProperty('--odo-dur', `${this.duracion()}ms`);

    let k = 0;
    for (const c of texto) {
      if (!/\d/.test(c)) {
        const s = document.createElement('span');
        s.textContent = c;
        visual.append(s);
        continue;
      }
      const col = document.createElement('span');
      col.className = 'odo-col';
      col.style.setProperty('--k', String(k++));
      const fantasma = document.createElement('span');
      fantasma.className = 'odo-fantasma';
      const cinta = document.createElement('span');
      cinta.className = 'odo-cinta';
      for (let n = 0; n < VUELTA * 2; n++) {
        const d = document.createElement('span');
        d.textContent = String(n % 10);
        cinta.append(d);
      }
      col.append(fantasma, cinta);
      visual.append(col);
    }
    host.append(lector, visual);
  }

  private rodar(): void {
    const host = this.el.nativeElement;
    const visual = host.querySelector<HTMLElement>('.odometro');
    if (!visual) {
      return;
    }
    void visual.offsetWidth; // fija la posición de partida antes de girar
    visual.querySelectorAll<HTMLElement>('.odo-col').forEach((col) => {
      const cinta = col.lastElementChild as HTMLElement;
      cinta.style.transform = `translateY(${(-100 * Number(col.dataset['objetivo'])) / (VUELTA * 2)}%)`;
    });
    visual.classList.remove('rodando');
    void visual.offsetWidth; // reinicia el desenfoque
    visual.classList.add('rodando');
  }
}
