import { Component, ElementRef, Signal, afterRenderEffect, computed, inject, output, signal, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ContadoresService } from '../../../core/services/contadores.service';
import { iniciales } from '../../../core/util/constantes';
import { IconComponent, NombreIcono } from '../icon/icon.component';
import { LogoComponent } from '../logo/logo.component';

interface Enlace {
  ruta: string;
  etiqueta: string;
  icono: NombreIcono;
  /** Contador numérico a la derecha. */
  contador?: Signal<number | null>;
  /** El contador se pinta en rojo cuando es > 0. */
  alerta?: boolean;
  /** Muestra la pastilla "LIVE". */
  live?: boolean;
  /** Visible para todos, pero restringido a administradores. */
  soloAdmin?: boolean;
}

const ROLES: Record<string, string> = {
  ADMIN: 'Administrador',
  TECNICO: 'Técnico',
  USER: 'Usuario reportante',
};

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, IconComponent, LogoComponent],
  host: { class: 'block h-full' },
  template: `
    <aside class="tema-fijo sidebar-vidrio relative flex h-full flex-col overflow-hidden border-r border-white/[0.07] text-slate-400">
      <!-- Resplandor de marca -->
      <div class="pointer-events-none absolute -top-24 -left-20 size-72 rounded-full bg-indigo-600/25 blur-3xl" aria-hidden="true"></div>
      <div class="pointer-events-none absolute -bottom-32 -right-24 size-72 rounded-full bg-violet-600/10 blur-3xl" aria-hidden="true"></div>

      <!-- Marca -->
      <a routerLink="/dashboard" class="relative flex items-center px-5 pt-6 pb-5" (click)="navegar.emit()" aria-label="FIXORA, ir al dashboard">
        <app-logo [tamano]="38" variante="oscuro" [conTexto]="true" />
      </a>
      <div class="relative mx-5 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>

      <!-- Navegación -->
      <nav class="relative flex-1 overflow-y-auto px-3 pb-4" aria-label="Navegación principal">
        <div class="flex items-center justify-between px-3 pt-4 pb-2.5">
          <span class="text-[12px] font-semibold text-slate-500">Operaciones</span>
        </div>

        <div class="relative" #contenedor>
        <!-- Píldora: sigue al enlace bajo el mouse (o con foco) y vuelve al activo al salir -->
        <span
          #pildora
          class="pildora-menu sin-transicion pointer-events-none absolute inset-x-0 top-0 rounded-xl opacity-0"
          aria-hidden="true"
        ></span>
        <ul class="lista-viva space-y-1" (mouseleave)="sobre.set(null)" (focusout)="sobre.set(null)" (animationend)="remedir.update((n) => n + 1)">
          @for (enlace of enlaces; track enlace.ruta) {
            <li>
              <a
                [routerLink]="enlace.ruta"
                routerLinkActive
                #rla="routerLinkActive"
                (isActiveChange)="marcarActivo(enlace.ruta, $event)"
                [attr.data-ruta]="enlace.ruta"
                [attr.aria-current]="rla.isActive ? 'page' : null"
                class="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors duration-300"
                [class]="objetivo() === enlace.ruta ? 'text-white' : rla.isActive ? 'text-slate-100' : 'text-slate-400'"
                (mouseenter)="sobre.set(enlace.ruta)"
                (focus)="sobre.set(enlace.ruta)"
                (click)="navegar.emit()"
              >
                <app-icon
                  [nombre]="enlace.icono"
                  [tamano]="19"
                  class="transition-colors duration-300"
                  [class]="objetivo() === enlace.ruta ? 'text-white' : rla.isActive ? 'text-indigo-300' : 'text-slate-500'"
                />
                <span class="min-w-0 flex-1 truncate">{{ enlace.etiqueta }}</span>

                @if (enlace.live) {
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30"
                                      >
                    <span class="relative flex size-1.5">
                      <span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                      <span class="relative inline-flex size-1.5 rounded-full bg-emerald-400"></span>
                    </span>
                    En vivo
                  </span>
                } @else if (enlace.contador && enlace.contador() !== null) {
                  <span
                    class="min-w-6 rounded-full px-2 py-0.5 text-center text-[11px] font-semibold tabular-nums ring-1"
                    [class]="claseContador(enlace, objetivo() === enlace.ruta)"
                  >
                    {{ formatear(enlace.contador()!) }}
                  </span>
                } @else if (enlace.soloAdmin && !auth.esAdmin()) {
                  <app-icon nombre="candado" [tamano]="14" class="text-slate-500" />
                }
              </a>
            </li>
          }
        </ul>
        </div>
      </nav>

      <!-- Usuario -->
      <div class="relative m-3 flex items-center gap-3 rounded-xl bg-white/[0.04] p-2.5 ring-1 ring-white/10 backdrop-blur">
        <span class="relative grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white">
          {{ inicialesUsuario() }}
          <span class="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-navy-900"></span>
        </span>
        <div class="min-w-0 flex-1 leading-tight">
          <p class="truncate text-[13px] font-semibold text-slate-100">{{ auth.usuario()?.nombre || 'Usuario' }}</p>
          <p class="truncate text-[11px] font-semibold text-indigo-400">{{ rolLegible() }}</p>
        </div>
        <button
          type="button"
          class="grid size-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-red-500/15 hover:text-red-300"
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          (click)="salir()"
        >
          <app-icon nombre="salir" [tamano]="17" />
        </button>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  readonly auth = inject(AuthService);
  private readonly contadores = inject(ContadoresService);
  readonly navegar = output<void>();

  private readonly contenedor = viewChild.required<ElementRef<HTMLElement>>('contenedor');
  private readonly pildora = viewChild.required<ElementRef<HTMLElement>>('pildora');

  /** Ruta de la vista actual (la avisa routerLinkActive al terminar de evaluar). */
  private readonly activa = signal<string | null>(null);
  /** Enlace bajo el mouse o con foco de teclado. */
  readonly sobre = signal<string | null>(null);
  /** A dónde va la píldora: el enlace señalado o, si no hay ninguno, el activo. */
  readonly objetivo = computed(() => this.sobre() ?? this.activa());

  private ultimoTop: number | null = null;
  private ultimaActiva: string | null = null;

  /** Se incrementa cuando termina la animación de entrada de las filas, para volver a medir. */
  readonly remedir = signal(0);

  constructor() {
    afterRenderEffect(() => {
      this.remedir();
      this.moverPildora(this.objetivo(), this.activa());
    });
  }

  marcarActivo(ruta: string, activo: boolean): void {
    if (activo) {
      this.activa.set(ruta);
    } else if (this.activa() === ruta) {
      this.activa.set(null);
    }
  }

  private moverPildora(ruta: string | null, activa: string | null): void {
    const pildora = this.pildora().nativeElement;
    const destino = ruta
      ? this.contenedor().nativeElement.querySelector<HTMLElement>(`a[data-ruta="${ruta}"]`)
      : null;
    if (!destino) {
      pildora.style.opacity = '0';
      return;
    }
    pildora.style.opacity = '1';
    // Posición en pantalla relativa al contenedor. No se usa offsetTop: las filas
    // tienen animación de transform y Chrome las toma como offsetParent (daría 0).
    const base = this.contenedor().nativeElement.getBoundingClientRect().top;
    const caja = destino.getBoundingClientRect();
    const top = Math.round(caja.top - base);
    const alto = caja.height;
    // Con el mouse la píldora solo se desliza (transición CSS: si el mouse corre,
    // se redirige desde donde esté, sin saltos). El estiramiento queda para los
    // cambios de vista hechos fuera del menú (enlaces del contenido, atrás/adelante).
    const estirar = this.sobre() === null && activa !== this.ultimaActiva;
    if (top !== this.ultimoTop) {
      pildora.getAnimations().forEach((a) => {
        if (!(a instanceof CSSTransition)) {
          a.cancel();
        }
      });
      if (estirar && this.ultimoTop !== null && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        pildora.classList.add('sin-transicion');
        // Estiramiento tipo gota: el borde delantero sale primero y la píldora
        // cubre origen y destino a la vez; después el borde trasero la alcanza.
        // Parte de donde esté ahora (por si una animación anterior sigue en curso).
        const ahora = pildora.getBoundingClientRect();
        const desde = ahora.top - base;
        const altoDesde = ahora.height || alto;
        const arriba = Math.min(desde, top);
        const abajo = Math.max(desde + altoDesde, top + alto);
        pildora.animate(
          [
            { transform: `translateY(${desde}px)`, height: `${altoDesde}px` },
            { transform: `translateY(${arriba}px)`, height: `${abajo - arriba}px`, offset: 0.42 },
            { transform: `translateY(${top}px)`, height: `${alto}px` },
          ],
          { duration: 560, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' },
        ).finished.then(
          () => pildora.classList.remove('sin-transicion'),
          () => pildora.classList.remove('sin-transicion'),
        );
      }
      pildora.style.transform = `translateY(${top}px)`;
      pildora.style.height = `${alto}px`;
      if (this.ultimoTop === null) {
        requestAnimationFrame(() => pildora.classList.remove('sin-transicion'));
      }
      this.ultimoTop = top;
    }

    // Destello solo al cambiar de vista (clic), no al pasar el mouse.
    if (activa !== this.ultimaActiva) {
      if (this.ultimaActiva !== null && activa !== null) {
        pildora.classList.remove('llegando');
        void pildora.offsetWidth; // reinicia la animación
        pildora.classList.add('llegando');
      }
      this.ultimaActiva = activa;
    }
  }

  readonly inicialesUsuario = computed(() => iniciales(this.auth.usuario()?.nombre || 'Usuario'));
  readonly rolLegible = computed(() => ROLES[this.auth.rol() ?? 'USER'] ?? 'Usuario');

  readonly enlaces: Enlace[] = [
    { ruta: '/dashboard', etiqueta: 'Dashboard', icono: 'dashboard' },
    {
      ruta: '/infraestructura',
      etiqueta: 'Infraestructura',
      icono: 'server',
      contador: this.contadores.activos,
    },
    {
      ruta: '/incidencias',
      etiqueta: 'Incidencias',
      icono: 'alerta',
      contador: this.contadores.incidenciasActivas,
      alerta: true,
    },
    {
      ruta: '/mantenimientos',
      etiqueta: 'Mantenimientos',
      icono: 'llave',
      contador: this.contadores.mantenimientosActivos,
    },
    { ruta: '/usuarios', etiqueta: 'Usuarios', icono: 'usuarios', soloAdmin: true },
    { ruta: '/tecnicos', etiqueta: 'Técnicos', icono: 'tecnico', soloAdmin: true },
    { ruta: '/configuracion', etiqueta: 'Configuración', icono: 'engranaje' },
  ];

  claseContador(enlace: Enlace, activo: boolean): string {
    if (activo) {
      return 'bg-indigo-400/20 text-white ring-indigo-300/40';
    }
    if (enlace.alerta && (enlace.contador?.() ?? 0) > 0) {
      return 'bg-red-500 text-white ring-red-400';
    }
    return 'bg-white/5 text-slate-300 ring-white/10';
  }

  formatear(n: number): string {
    return n.toLocaleString('en-US');
  }

  salir(): void {
    this.auth.logout();
  }
}
