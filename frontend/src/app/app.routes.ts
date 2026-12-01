import { Routes } from '@angular/router';
import { authGuard, guestGuard, rolGuard } from './core/guards/auth.guard';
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
    path: 'restablecer',
    title: 'Restablecer contraseña · FIXORA',
    loadComponent: () =>
      import('./features/auth/restablecer/restablecer-password.component').then(
        (m) => m.RestablecerPasswordComponent,
      ),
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
        data: { titulo: 'Dashboard general', seccion: '' },
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'incidencias',
        title: 'Incidencias · FIXORA',
        data: { titulo: 'Incidencias', seccion: 'Operaciones' },
        loadComponent: () =>
          import('./features/incidencias/incidencias.component').then(
            (m) => m.IncidenciasComponent,
          ),
      },
      {
        path: 'infraestructura',
        title: 'Infraestructura · FIXORA',
        data: { titulo: 'Infraestructura / Activos', seccion: 'Operaciones' },
        loadComponent: () =>
          import('./features/infraestructura/infraestructura.component').then(
            (m) => m.InfraestructuraComponent,
          ),
      },
      {
        path: 'mantenimientos',
        title: 'Mantenimientos · FIXORA',
        data: { titulo: 'Mantenimientos', seccion: 'Operaciones' },
        loadComponent: () =>
          import('./features/mantenimientos/mantenimientos.component').then(
            (m) => m.MantenimientosComponent,
          ),
      },
      {
        path: 'tecnicos',
        title: 'Técnicos · FIXORA',
        // Catálogo de administración: el backend exige ADMIN para escribir.
        canActivate: [rolGuard('ADMIN')],
        data: { titulo: 'Técnicos', seccion: 'Personas' },
        loadComponent: () =>
          import('./features/tecnicos/tecnicos.component').then((m) => m.TecnicosComponent),
      },
      {
        path: 'configuracion',
        title: 'Configuración · FIXORA',
        data: { titulo: 'Configuración', seccion: 'Sistema' },
        loadComponent: () =>
          import('./features/configuracion/configuracion.component').then(
            (m) => m.ConfiguracionComponent,
          ),
      },
      {
        path: 'acceso-denegado',
        title: 'Acceso denegado · FIXORA',
        data: { titulo: 'Acceso denegado', seccion: '' },
        loadComponent: () =>
          import('./features/acceso-denegado/acceso-denegado.component').then(
            (m) => m.AccesoDenegadoComponent,
          ),
      },
      // Las categorías viven en Configuración: se abre directamente su pestaña.
      { path: 'categorias', redirectTo: () => '/configuracion?tab=categorias' },
      {
        path: 'usuarios',
        title: 'Usuarios · FIXORA',
        data: { titulo: 'Usuarios', seccion: 'Personas' },
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () =>
          import('./features/usuarios/usuarios.component').then((m) => m.UsuariosComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
