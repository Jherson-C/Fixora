import { Routes } from '@angular/router';
import { authGuard, guestGuard, rolGuard } from './core/guards/auth.guard';
import { MainLayoutComponent } from './layout/main-layout.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        data: { titulo: 'Dashboard general', seccion: '' },
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'incidencias',
        data: { titulo: 'Incidencias', seccion: 'Operaciones' },
        loadComponent: () =>
          import('./features/incidencias/incidencias.component').then(
            (m) => m.IncidenciasComponent,
          ),
      },
      {
        path: 'infraestructura',
        data: { titulo: 'Infraestructura / Activos', seccion: 'Operaciones' },
        loadComponent: () =>
          import('./features/infraestructura/infraestructura.component').then(
            (m) => m.InfraestructuraComponent,
          ),
      },
      {
        path: 'mantenimientos',
        data: { titulo: 'Mantenimientos', seccion: 'Operaciones' },
        loadComponent: () =>
          import('./features/mantenimientos/mantenimientos.component').then(
            (m) => m.MantenimientosComponent,
          ),
      },
      {
        path: 'tecnicos',
        data: { titulo: 'Técnicos', seccion: 'Personas' },
        loadComponent: () =>
          import('./features/tecnicos/tecnicos.component').then((m) => m.TecnicosComponent),
      },
      {
        path: 'configuracion',
        data: { titulo: 'Configuración', seccion: 'Sistema' },
        loadComponent: () =>
          import('./features/configuracion/configuracion.component').then(
            (m) => m.ConfiguracionComponent,
          ),
      },
      {
        path: 'acceso-denegado',
        data: { titulo: 'Acceso denegado', seccion: '' },
        loadComponent: () =>
          import('./features/acceso-denegado/acceso-denegado.component').then(
            (m) => m.AccesoDenegadoComponent,
          ),
      },
      // Las categorías ahora viven en Configuración.
      { path: 'categorias', redirectTo: 'configuracion' },
      {
        path: 'usuarios',
        data: { titulo: 'Usuarios', seccion: 'Personas' },
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () =>
          import('./features/usuarios/usuarios.component').then((m) => m.UsuariosComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
