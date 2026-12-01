import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

const ROLES: Record<string, string> = {
  ADMIN: 'Administrador',
  TECNICO: 'Técnico',
  USER: 'Usuario reportante',
};

/** Destino de rolGuard cuando el rol del usuario no alcanza para una ruta (403). */
@Component({
  selector: 'app-acceso-denegado',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="card mx-auto mt-6 max-w-lg overflow-hidden text-center">
      <div class="h-1 bg-gradient-to-r from-amber-500 to-red-500"></div>
      <div class="px-8 py-12">
        <span class="mx-auto grid size-16 place-items-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
          <app-icon nombre="candado" [tamano]="28" />
        </span>
        <p class="eyebrow mt-6 text-amber-600">Error 403 · Acceso denegado</p>
        <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">No tienes permiso para ver esta sección</h1>
        <p class="mx-auto mt-3 max-w-sm text-sm text-slate-500">
          @if (ruta()) {
            La ruta <code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12.5px] text-slate-700">{{ ruta() }}</code>
            está reservada para administradores.
          } @else {
            Esta sección está reservada para otro rol.
          }
          Tu rol actual es <strong class="text-slate-900">{{ rol() }}</strong>.
        </p>
        <div class="mt-8 flex flex-wrap justify-center gap-2">
          <a routerLink="/dashboard" class="btn btn-primary"><app-icon nombre="dashboard" [tamano]="16" /> Ir al dashboard</a>
          <a routerLink="/configuracion" [queryParams]="{ tab: 'permisos' }" class="btn btn-secondary">Ver mis permisos</a>
        </div>
      </div>
    </div>
  `,
})
export class AccesoDenegadoComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);

  readonly ruta = computed(() => this.route.snapshot.queryParamMap.get('ruta'));
  readonly rol = computed(() => ROLES[this.auth.rol() ?? 'USER'] ?? 'Usuario');
}
