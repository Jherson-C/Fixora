import { Component, computed, inject, output } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-topbar',
  template: `
    <header
      class="fixora-topbar d-flex align-items-center justify-content-between px-3 px-md-4 py-2"
    >
      <div class="d-flex align-items-center gap-3">
        <button
          type="button"
          class="btn btn-sm btn-light d-lg-none"
          aria-label="Abrir menú"
          (click)="toggleMenu.emit()"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M3 6h18M3 12h18M3 18h18"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </button>
        <div>
          <div class="fw-semibold">Centro de Mando Operativo</div>
          <small class="text-muted">Supervisión de infraestructura, incidencias y mantenimiento</small>
        </div>
      </div>

      <div class="d-flex align-items-center gap-3">
        <div class="d-flex align-items-center gap-2">
          <span class="fixora-avatar">{{ iniciales() }}</span>
          <div class="d-none d-md-block lh-1">
            <div class="small fw-semibold">{{ nombre() }}</div>
            <small class="text-muted">{{ auth.rol() || 'USER' }}</small>
          </div>
          <button type="button" class="btn btn-sm btn-outline-secondary" (click)="salir()">
            Salir
          </button>
        </div>
      </div>
    </header>
  `,
})
export class TopbarComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly toggleMenu = output<void>();

  readonly nombre = computed(() => this.auth.usuario()?.nombre || 'Usuario');

  readonly iniciales = computed(() => {
    const nombre = this.nombre().trim();
    const partes = nombre.split(/\s+/).filter(Boolean);
    if (!partes.length) {
      return 'U';
    }
    if (partes.length === 1) {
      return partes[0].slice(0, 2).toUpperCase();
    }
    return (partes[0][0] + partes[1][0]).toUpperCase();
  });

  salir(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
