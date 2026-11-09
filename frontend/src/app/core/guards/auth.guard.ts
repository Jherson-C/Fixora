import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Rol } from '../models/usuario.model';
import { AuthService } from '../services/auth.service';

/**
 * Exige una sesión vigente (token presente y no expirado).
 * Si no la hay, envía al login recordando la ruta solicitada.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Se mira antes de validar: sesionVigente() limpia el token si venció.
  const habiaToken = auth.token() !== null || auth.sesionVencioAlCargar();
  if (auth.sesionVigente()) {
    return true;
  }

  const alLogin = (motivo: string | null) =>
    router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url, ...(motivo ? { motivo } : {}) },
    });

  // Access token vencido pero con refresh token: se renueva sin pedir credenciales.
  if (auth.puedeRenovar()) {
    return auth.refrescarToken().pipe(
      map(() => true),
      catchError(() => {
        auth.logout('expirada');
        return of(alLogin('expirada'));
      }),
    );
  }

  return alLogin(habiaToken ? 'expirada' : state.url !== '/' ? 'requerida' : null);
};

/** Evita que un usuario ya autenticado vuelva a la pantalla de login. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.sesionVigente() ? router.createUrlTree(['/dashboard']) : true;
};

/**
 * Restringe una ruta a ciertos roles (el backend también lo valida).
 * Si el perfil aún no está en memoria, lo carga antes de decidir.
 *
 *   canActivate: [rolGuard('ADMIN')]
 */
export function rolGuard(...roles: Rol[]): CanActivateFn {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const denegado = () =>
      router.createUrlTree(['/acceso-denegado'], { queryParams: { ruta: state.url } });

    return auth.asegurarPerfil().pipe(
      map((usuario) => (usuario.rol && roles.includes(usuario.rol) ? true : denegado())),
    );
  };
}

/** Atajo usado por las rutas de administración (equivale a rolGuard('ADMIN')). */
export const adminGuard: CanActivateFn = rolGuard('ADMIN');
