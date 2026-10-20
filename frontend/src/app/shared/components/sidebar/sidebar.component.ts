import { Component, inject, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface Enlace {
  ruta: string;
  etiqueta: string;
  icono: string;
  soloAdmin?: boolean;
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside class="fixora-sidebar d-flex flex-column h-100">
      <div class="fixora-brand px-3 py-3">
        <div class="d-flex align-items-center gap-2">
          <span class="fixora-brand-logo">◈</span>
          <div>
            <div class="fw-bold lh-1">FIXORA</div>
            <small class="text-uppercase" style="font-size: 0.65rem; letter-spacing: 0.12em">
              Operations Platform
            </small>
          </div>
        </div>
      </div>

      <nav class="nav flex-column px-2 pb-3 gap-1">
        <span class="fixora-nav-seccion px-2">OPERACIONES</span>

        @for (enlace of enlaces; track enlace.ruta) {
          @if (!enlace.soloAdmin || auth.esAdmin()) {
            <a
              class="nav-link fixora-nav-link"
              [routerLink]="enlace.ruta"
              routerLinkActive="active"
              (click)="navegar.emit()"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path [attr.d]="enlace.icono" fill="currentColor" />
              </svg>
              <span>{{ enlace.etiqueta }}</span>
            </a>
          }
        }
      </nav>

      <div class="mt-auto px-3 py-3 border-top border-secondary border-opacity-25">
        <small class="text-uppercase text-white-50" style="font-size: 0.65rem">
          T2 · Soluciones Web
        </small>
        <div class="small text-white-50">Angular + Spring Boot</div>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  readonly auth = inject(AuthService);
  readonly navegar = output<void>();

  readonly enlaces: Enlace[] = [
    {
      ruta: '/dashboard',
      etiqueta: 'Dashboard',
      icono: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
    },
    {
      ruta: '/infraestructura',
      etiqueta: 'Infraestructura',
      icono: 'M2 20h20v-4H2v4zm2-3h2v2H4v-2zM2 4v4h20V4H2zm4 3H4V5h2v2zm-4 7h20v-4H2v4zm2-3h2v2H4v-2z',
    },
    {
      ruta: '/incidencias',
      etiqueta: 'Incidencias',
      icono: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
    },
    {
      ruta: '/mantenimientos',
      etiqueta: 'Mantenimientos',
      icono:
        'M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z',
    },
    {
      ruta: '/tecnicos',
      etiqueta: 'Técnicos',
      icono:
        'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
    },
    {
      ruta: '/categorias',
      etiqueta: 'Categorías',
      icono:
        'M17.63 5.84C17.27 5.33 16.67 5 16 5L5 5.01C3.9 5.01 3 5.9 3 7v10c0 1.1.9 1.99 2 1.99L16 19c.67 0 1.27-.33 1.63-.84L22 12l-4.37-6.16z',
    },
    {
      ruta: '/usuarios',
      etiqueta: 'Usuarios',
      icono:
        'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
      soloAdmin: true,
    },
  ];
}
