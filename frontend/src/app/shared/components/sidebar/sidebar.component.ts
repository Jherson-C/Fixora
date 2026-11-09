import { Component, Signal, computed, inject, output } from '@angular/core';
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
    <aside class="tema-fijo relative flex h-full flex-col overflow-hidden border-r border-white/5 bg-navy-900 text-slate-400">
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
          <span class="text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">Operaciones</span>
          <span class="font-mono text-[10.5px] text-slate-500">CMDB v4</span>
        </div>

        <ul class="space-y-1">
          @for (enlace of enlaces; track enlace.ruta) {
            <li>
              <a
                [routerLink]="enlace.ruta"
                routerLinkActive
                #rla="routerLinkActive"
                [attr.aria-current]="rla.isActive ? 'page' : null"
                class="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors"
                [class]="rla.isActive ? activo : inactivo"
                (click)="navegar.emit()"
              >
                <app-icon [nombre]="enlace.icono" [tamano]="19" [class]="rla.isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'" />
                <span class="min-w-0 flex-1 truncate">{{ enlace.etiqueta }}</span>

                @if (enlace.live) {
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-wide ring-1"
                    [class]="rla.isActive ? 'bg-white/15 text-white ring-white/25' : 'bg-emerald-500/10 text-emerald-300 ring-emerald-400/30'"
                  >
                    <span class="relative flex size-1.5">
                      <span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                      <span class="relative inline-flex size-1.5 rounded-full bg-emerald-400"></span>
                    </span>
                    LIVE
                  </span>
                } @else if (enlace.contador && enlace.contador() !== null) {
                  <span
                    class="min-w-6 rounded-full px-2 py-0.5 text-center font-mono text-[11px] font-semibold tabular-nums ring-1"
                    [class]="claseContador(enlace, rla.isActive)"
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
      </nav>

      <!-- Usuario -->
      <div class="relative m-3 flex items-center gap-3 rounded-xl bg-white/[0.04] p-2.5 ring-1 ring-white/10 backdrop-blur">
        <span class="relative grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white">
          {{ inicialesUsuario() }}
          <span class="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-navy-800"></span>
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

  readonly activo =
    'bg-gradient-to-r from-[#4f46e5] to-[#7c3aed] text-white shadow-lg shadow-[#4f46e5]/30 ring-1 ring-inset ring-white/15';
  readonly inactivo = 'text-slate-400 hover:bg-white/5 hover:text-slate-100';

  readonly inicialesUsuario = computed(() => iniciales(this.auth.usuario()?.nombre || 'Usuario'));
  readonly rolLegible = computed(() => ROLES[this.auth.rol() ?? 'USER'] ?? 'Usuario');

  readonly enlaces: Enlace[] = [
    { ruta: '/dashboard', etiqueta: 'Dashboard', icono: 'dashboard', live: true },
    {
      ruta: '/infraestructura',
      etiqueta: 'Infraestructura / Activos',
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
      return 'bg-white/20 text-white ring-white/30';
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
