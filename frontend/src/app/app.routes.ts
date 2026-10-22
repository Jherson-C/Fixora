import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/guards/auth.guard';
import { MainLayoutComponent } from './layout/main-layout.component';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Iniciar sesión · FIXORA',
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
        title: 'Dashboard · FIXORA',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'incidencias',
        title: 'Incidencias · FIXORA',
        loadComponent: () =>
          import('./features/incidencias/incidencias.component').then(
            (m) => m.IncidenciasComponent,
          ),
      },
      {
        path: 'infraestructura',
        title: 'Infraestructura · FIXORA',
        loadComponent: () =>
          import('./features/infraestructura/infraestructura.component').then(
            (m) => m.InfraestructuraComponent,
          ),
      },
      {
        path: 'mantenimientos',
        title: 'Mantenimientos · FIXORA',
        loadComponent: () =>
          import('./features/mantenimientos/mantenimientos.component').then(
            (m) => m.MantenimientosComponent,
          ),
      },
      {
        path: 'tecnicos',
        title: 'Técnicos · FIXORA',
        // Catálogo de administración: el backend exige ADMIN para escribir
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/tecnicos/tecnicos.component').then((m) => m.TecnicosComponent),
      },
      {
        path: 'categorias',
        title: 'Categorías · FIXORA',
        // Catálogo de administración: el backend exige ADMIN para escribir
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/categorias/categorias.component').then((m) => m.CategoriasComponent),
      },
      {
        path: 'usuarios',
        title: 'Usuarios · FIXORA',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/usuarios/usuarios.component').then((m) => m.UsuariosComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
