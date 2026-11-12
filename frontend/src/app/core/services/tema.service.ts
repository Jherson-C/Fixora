import { Injectable, computed, effect, signal } from '@angular/core';

export type ModoTema = 'claro' | 'oscuro' | 'sistema';
export type Densidad = 'comoda' | 'compacta';

const CLAVE_TEMA = 'fixora.tema';
const CLAVE_DENSIDAD = 'fixora.densidad';

function leer<T extends string>(clave: string, defecto: T, validos: readonly T[]): T {
  try {
    const valor = localStorage.getItem(clave) as T | null;
    return valor && validos.includes(valor) ? valor : defecto;
  } catch {
    return defecto;
  }
}

function guardar(clave: string, valor: string): void {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    // Sin almacenamiento la preferencia dura solo esta sesión.
  }
}

/**
 * Preferencias visuales del usuario (se guardan en este navegador).
 * Aplica las clases `dark` y `densidad-compacta` sobre <html>; los estilos
 * globales hacen el resto. index.html las aplica antes del primer pintado.
 */
@Injectable({ providedIn: 'root' })
export class TemaService {
  // matchMedia no existe en algunos entornos (p. ej. jsdom en los tests).
  private readonly consulta =
    typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
  private readonly sistemaOscuro = signal(this.consulta?.matches ?? false);

  readonly modo = signal<ModoTema>(leer(CLAVE_TEMA, 'claro', ['claro', 'oscuro', 'sistema']));
  readonly densidad = signal<Densidad>(leer(CLAVE_DENSIDAD, 'comoda', ['comoda', 'compacta']));

  /** Tema efectivo tras resolver "sistema". */
  readonly oscuro = computed(() => this.modo() === 'oscuro' || (this.modo() === 'sistema' && this.sistemaOscuro()));

  constructor() {
    this.consulta?.addEventListener('change', (e) => this.sistemaOscuro.set(e.matches));

    effect(() => {
      const raiz = document.documentElement;
      raiz.classList.toggle('dark', this.oscuro());
      raiz.classList.toggle('densidad-compacta', this.densidad() === 'compacta');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', this.oscuro() ? '#070d1a' : '#0b1220');
    });
  }

  private temporizador: ReturnType<typeof setTimeout> | undefined;

  cambiarModo(modo: ModoTema): void {
    // Los colores se funden durante el cambio en lugar de saltar.
    const raiz = document.documentElement;
    raiz.classList.add('cambiando-tema');
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => raiz.classList.remove('cambiando-tema'), 450);
    this.modo.set(modo);
    guardar(CLAVE_TEMA, modo);
  }

  alternar(): void {
    this.cambiarModo(this.oscuro() ? 'claro' : 'oscuro');
  }

  cambiarDensidad(densidad: Densidad): void {
    this.densidad.set(densidad);
    guardar(CLAVE_DENSIDAD, densidad);
  }
}
