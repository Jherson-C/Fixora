import { Component, Signal, WritableSignal, computed, input, signal } from '@angular/core';
import { Pagina } from '../../../core/models/pagina.model';
import { IconComponent } from '../icon/icon.component';

/**
 * Estado de paginación común. `pagina` es 1-based en la UI; el backend usa 0-based.
 */
export abstract class PaginadorBase {
  readonly pagina = signal(1);
  readonly tamano: WritableSignal<number>;
  abstract readonly total: Signal<number>;

  constructor(tamano: number) {
    this.tamano = signal(tamano);
  }

  readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / this.tamano())));
  protected readonly actual = computed(() => Math.min(this.pagina(), this.paginas()));
  readonly desde = computed(() => (this.total() ? (this.actual() - 1) * this.tamano() + 1 : 0));
  readonly hasta = computed(() => Math.min(this.actual() * this.tamano(), this.total()));

  /** Números de página visibles (0 representa "…"). */
  readonly botones = computed(() => {
    const n = this.paginas();
    const p = this.actual();
    if (n <= 7) {
      return Array.from({ length: n }, (_, i) => i + 1);
    }
    const orden = [...new Set([1, n, p - 1, p, p + 1].filter((x) => x >= 1 && x <= n))].sort((a, b) => a - b);
    const res: number[] = [];
    orden.forEach((x, i) => {
      if (i && x - orden[i - 1] > 1) {
        res.push(0);
      }
      res.push(x);
    });
    return res;
  });

  esActual(n: number): boolean {
    return n === this.actual();
  }

  ir(n: number): void {
    this.pagina.set(Math.min(Math.max(1, n), this.paginas()));
  }

  cambiarTamano(tamano: number): void {
    this.tamano.set(tamano);
    this.reiniciar();
  }

  reiniciar(): void {
    this.pagina.set(1);
  }
}

/** Paginación en cliente sobre una lista reactiva ya cargada. */
export class Paginador<T> extends PaginadorBase {
  readonly total: Signal<number>;
  readonly items: Signal<T[]>;

  constructor(fuente: Signal<T[]>, tamano = 10) {
    super(tamano);
    this.total = computed(() => fuente().length);
    this.items = computed(() => {
      const p = this.actual();
      return fuente().slice((p - 1) * this.tamano(), p * this.tamano());
    });
  }
}

/**
 * Paginación en servidor: el total viene del backend y cada cambio de
 * `pagina` / `tamano` dispara una nueva petición (la hace el componente).
 */
export class PaginadorServidor extends PaginadorBase {
  readonly total = signal(0);

  /** Página para el backend (0-based). */
  readonly paginaApi = computed(() => this.pagina() - 1);

  /** Sincroniza el estado con la respuesta del backend. */
  aplicar(respuesta: Pagina<unknown>): void {
    this.total.set(respuesta.page.totalElements);
    // Si se borró el último registro de la última página, retrocede.
    if (respuesta.page.totalPages > 0 && respuesta.page.number >= respuesta.page.totalPages) {
      this.pagina.set(respuesta.page.totalPages);
    }
  }
}

@Component({
  selector: 'app-paginador',
  imports: [IconComponent],
  template: `
    @let p = paginador();
    <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-300/40 px-5 py-3 text-[13px] text-slate-500">
      <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span>
          Mostrando <strong class="font-semibold text-slate-900 tabular-nums">{{ p.desde() }}–{{ p.hasta() }}</strong> de
          <strong class="font-semibold text-slate-900 tabular-nums">{{ p.total() }}</strong> {{ entidad() }}
        </span>
        @if (tamanos().length) {
          <label class="flex items-center gap-2">
            Filas por página
            <select class="input h-8 w-auto py-0 pr-8 pl-2.5 text-xs" [value]="p.tamano()" (change)="p.cambiarTamano(+$any($event.target).value)">
              @for (t of tamanos(); track t) {
                <option [value]="t" [selected]="t === p.tamano()">{{ t }}</option>
              }
            </select>
          </label>
        }
      </div>
      @if (p.paginas() > 1) {
        <nav class="flex items-center gap-1" aria-label="Paginación">
          <button type="button" [class]="boton" aria-label="Página anterior" [disabled]="p.esActual(1) || cargando()" (click)="p.ir(p.pagina() - 1)">
            <app-icon nombre="derecha" [tamano]="14" class="rotate-180" />
          </button>
          @for (n of p.botones(); track $index) {
            @if (n === 0) {
              <span class="px-1 text-slate-400">…</span>
            } @else {
              <button
                type="button"
                [class]="p.esActual(n) ? botonActivo : boton"
                [attr.aria-current]="p.esActual(n) ? 'page' : null"
                [disabled]="cargando()"
                (click)="p.ir(n)"
              >{{ n }}</button>
            }
          }
          <button type="button" [class]="boton" aria-label="Página siguiente" [disabled]="p.esActual(p.paginas()) || cargando()" (click)="p.ir(p.pagina() + 1)">
            <app-icon nombre="derecha" [tamano]="14" />
          </button>
        </nav>
      }
    </div>
  `,
})
export class PaginadorComponent {
  readonly paginador = input.required<PaginadorBase>();
  readonly entidad = input('registros');
  /** Opciones de "Filas por página"; vacío = sin selector. */
  readonly tamanos = input<number[]>([]);
  readonly cargando = input(false);

  readonly boton =
    'grid h-8 min-w-8 place-items-center rounded-lg bg-superficie px-2 text-xs font-semibold text-slate-600 tabular-nums ring-1 ring-slate-300/50 hover:ring-slate-300 disabled:opacity-40';
  readonly botonActivo =
    'grid h-8 min-w-8 place-items-center rounded-lg bg-marca px-2 text-xs font-semibold text-white tabular-nums ring-1 ring-indigo-600';
}
