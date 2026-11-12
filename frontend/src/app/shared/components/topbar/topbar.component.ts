import { Component, computed, inject, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { TemaService } from '../../../core/services/tema.service';
import { iniciales } from '../../../core/util/constantes';
import { IconComponent } from '../icon/icon.component';

interface Miga {
  seccion: string;
  titulo: string;
  enIncidencias: boolean;
}

@Component({
  selector: 'app-topbar',
  imports: [RouterLink, IconComponent],
  template: `
    <header class="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-slate-300/40 bg-superficie/55 px-4 backdrop-blur-xl backdrop-saturate-150 sm:px-6 lg:px-8">
      <button type="button" class="btn-icon lg:hidden" aria-label="Abrir menú" (click)="toggleMenu.emit()">
        <app-icon nombre="menu" />
      </button>

      <nav class="flex min-w-0 items-center gap-2 text-[13px] text-slate-500" aria-label="Ruta de navegación">
        <a routerLink="/dashboard" class="hidden items-center gap-1.5 hover:text-slate-900 sm:flex">
          <app-icon nombre="dashboard" [tamano]="14" />
          Centro de Mando
        </a>
        <app-icon nombre="derecha" [tamano]="14" class="hidden text-slate-300 sm:inline-flex" />
        @if (miga().seccion) {
          <span class="hidden md:inline">{{ miga().seccion }}</span>
          <app-icon nombre="derecha" [tamano]="14" class="hidden text-slate-300 md:inline-flex" />
        }
        <strong class="truncate font-semibold text-slate-900">{{ miga().titulo }}</strong>
      </nav>

      <div class="ml-auto flex items-center gap-3">
        <span class="hidden h-8 items-center gap-2 rounded-full bg-slate-500/5 px-3 text-xs font-semibold text-slate-600 ring-1 ring-slate-300/60 xl:inline-flex">
          <span class="size-1.5 rounded-full bg-emerald-500"></span>
          {{ hoy }}
        </span>
        <button
          type="button"
          class="btn-icon size-9 rounded-xl ring-1 ring-slate-300/60"
          [title]="tema.oscuro() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          [attr.aria-label]="tema.oscuro() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          (click)="tema.alternar()"
        >
          @if (tema.oscuro()) {
            <app-icon nombre="sol" [tamano]="17" class="girar-entrada" />
          } @else {
            <app-icon nombre="luna" [tamano]="17" class="girar-entrada" />
          }
        </button>
        @if (!miga().enIncidencias) {
          <a routerLink="/incidencias" [queryParams]="{ nueva: 1 }" class="btn btn-primary">
            <app-icon nombre="mas" [tamano]="16" />
            <span class="hidden sm:inline">Reportar incidencia</span>
          </a>
        }
        <a
          routerLink="/configuracion"
          [queryParams]="{ tab: 'perfil' }"
          class="hidden size-9 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white ring-2 ring-superficie md:grid"
          [title]="'Mi perfil: ' + (auth.usuario()?.nombre || '')"
        >{{ inicialesUsuario() }}</a>
      </div>
    </header>
  `,
})
export class TopbarComponent {
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly tema = inject(TemaService);
  readonly inicialesUsuario = computed(() => iniciales(this.auth.usuario()?.nombre || 'Usuario'));
  private readonly route = inject(ActivatedRoute);

  readonly toggleMenu = output<void>();

  readonly hoy = new Date().toLocaleDateString('es', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  private readonly navegacion = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.leerMiga()),
      startWith(this.leerMiga()),
    ),
    { initialValue: { seccion: '', titulo: '', enIncidencias: false } as Miga },
  );

  readonly miga = computed(() => this.navegacion());

  private leerMiga(): Miga {
    let actual = this.route.snapshot;
    while (actual.firstChild) {
      actual = actual.firstChild;
    }
    return {
      seccion: (actual.data['seccion'] as string) ?? '',
      titulo: (actual.data['titulo'] as string) ?? 'Dashboard',
      enIncidencias: this.router.url.startsWith('/incidencias'),
    };
  }
}
