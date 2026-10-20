import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { SidebarComponent } from '../shared/components/sidebar/sidebar.component';
import { TopbarComponent } from '../shared/components/topbar/topbar.component';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  template: `
    <div class="fixora-layout">
      @if (menuAbierto()) {
        <div class="fixora-sidebar-backdrop d-lg-none" (click)="menuAbierto.set(false)"></div>
      }

      <div class="fixora-sidebar-wrap" [class.abierto]="menuAbierto()">
        <app-sidebar (navegar)="menuAbierto.set(false)" />
      </div>

      <div class="fixora-contenido">
        <app-topbar (toggleMenu)="alternarMenu()" />
        <main class="fixora-main flex-grow-1 p-3 p-md-4">
          <router-outlet />
        </main>
        <footer class="text-center text-muted small py-3 border-top bg-white">
          FIXORA · Gestión de Incidencias y Mantenimiento — T2 Soluciones Web
        </footer>
      </div>
    </div>
  `,
})
export class MainLayoutComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly menuAbierto = signal(false);

  ngOnInit(): void {
    // Al recargar la página, si hay token pero no perfil cargado, lo recuperamos.
    if (this.auth.autenticado() && !this.auth.usuario()) {
      this.auth.cargarPerfil().subscribe({ error: () => undefined });
    }
  }

  alternarMenu(): void {
    this.menuAbierto.update((valor) => !valor);
  }
}
