import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/services/auth.service';
import { ContadoresService } from '../core/services/contadores.service';
import { DemoAvisoComponent } from '../demo/demo-aviso.component';
import { SidebarComponent } from '../shared/components/sidebar/sidebar.component';
import { TopbarComponent } from '../shared/components/topbar/topbar.component';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, DemoAvisoComponent, SidebarComponent, TopbarComponent],
  template: `
    <div class="fondo-app flex min-h-dvh">
      @if (menuAbierto()) {
        <div class="fixed inset-0 z-40 animate-fade-in bg-navy-950/50 backdrop-blur-[2px] lg:hidden" (click)="menuAbierto.set(false)"></div>
      }

      <div
        class="vt-menu fixed inset-y-0 left-0 z-50 w-[272px] shrink-0 transition-transform duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0"
        [class]="menuAbierto() ? 'translate-x-0 shadow-2xl' : '-translate-x-full'"
      >
        <app-sidebar (navegar)="menuAbierto.set(false)" />
      </div>

      <div class="flex min-w-0 flex-1 flex-col">
        @if (esDemo) {
          <app-demo-aviso />
        }
        <app-topbar (toggleMenu)="alternarMenu()" />
        <main class="vt-contenido contenido-rutamx-auto w-full max-w-[1480px] flex-1 px-4 pt-6 pb-10 sm:px-6 lg:px-8 lg:pt-7">
          <router-outlet />
        </main>
        <footer class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-300/40 px-4 py-4 text-xs text-slate-400 sm:px-6 lg:px-8">
          <span class="flex items-center gap-2"><span class="size-1.5 rounded-full bg-nucleo"></span>FIXORA, plataforma de operaciones</span>
          <span>T2 Soluciones Web</span>
        </footer>
      </div>
    </div>
  `,
})
export class MainLayoutComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly contadores = inject(ContadoresService);
  readonly esDemo = environment.demo;
  readonly menuAbierto = signal(false);

  ngOnInit(): void {
    // Al recargar la página, si hay token pero no perfil cargado, lo recuperamos.
    if (this.auth.autenticado() && !this.auth.usuario()) {
      this.auth.cargarPerfil().subscribe({ error: () => undefined });
    }
    this.contadores.refrescar();
  }

  alternarMenu(): void {
    this.menuAbierto.update((valor) => !valor);
  }
}
