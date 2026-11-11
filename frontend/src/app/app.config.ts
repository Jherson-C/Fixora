import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ActivatedRouteSnapshot,
  ViewTransitionInfo,
  provideRouter,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { cacheInterceptor } from './core/interceptors/cache.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';

function rutaFinal(snapshot: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
  let actual = snapshot;
  while (actual.firstChild) {
    actual = actual.firstChild;
  }
  return actual;
}

/**
 * Transición entre vistas (desenfoque, ver styles.css). Se omite cuando solo
 * cambian los parámetros de la URL (abrir un modal con ?nueva=1, filtros…)
 * y cuando el usuario pide menos movimiento.
 */
function alCrearTransicion({ transition, from, to }: ViewTransitionInfo): void {
  const mismaVista = rutaFinal(from).routeConfig === rutaFinal(to).routeConfig;
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (mismaVista || reducir) {
    transition.skipTransition();
    return;
  }
  // Activa los view-transition-name (styles.css) antes de capturar la vista saliente.
  // Contador: si se navega dos veces seguidas, la primera no quita la clase a la segunda.
  const raiz = document.documentElement;
  enCurso++;
  raiz.classList.add('navegando');
  transition.finished.finally(() => {
    if (--enCurso === 0) {
      raiz.classList.remove('navegando');
    }
  });
}

let enCurso = 0;

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
      withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated: alCrearTransicion }),
    ),
    // Orden: el de errores envuelve al de autenticación, para que este pueda
    // renovar el token antes de que un 401 cierre la sesión; la caché va al final.
    provideHttpClient(withInterceptors([errorInterceptor, authInterceptor, cacheInterceptor])),
  ],
};
