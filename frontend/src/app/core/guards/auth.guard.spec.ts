import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Observable, firstValueFrom, isObservable } from 'rxjs';
import { jwtDePrueba } from '../services/token-storage.service.spec';
import { authGuard, guestGuard, rolGuard } from './auth.guard';

const estado = (url: string) => ({ url }) as RouterStateSnapshot;
const ruta = {} as ActivatedRouteSnapshot;

function ejecutar(guard: typeof authGuard, url = '/incidencias') {
  return TestBed.runInInjectionContext(() => guard(ruta, estado(url)));
}

async function resolver(resultado: unknown): Promise<boolean | UrlTree> {
  return isObservable(resultado) ? firstValueFrom(resultado as Observable<boolean | UrlTree>) : (resultado as boolean | UrlTree);
}

describe('Guards de autenticación y rol', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  function iniciarSesion(rol: string | null, vida = 3600) {
    sessionStorage.setItem('fixora.token', jwtDePrueba(vida));
    if (rol) {
      sessionStorage.setItem('fixora.usuario', JSON.stringify({ id: 1, nombre: 'Ana', correo: 'ana@fixora.com', rol }));
    }
  }

  it('authGuard deja pasar con sesión vigente', () => {
    iniciarSesion('USER');
    expect(ejecutar(authGuard)).toBe(true);
  });

  it('authGuard redirige al login conservando la ruta pedida', () => {
    const resultado = ejecutar(authGuard, '/mantenimientos?ver=3') as UrlTree;
    const router = TestBed.inject(Router);

    expect(router.serializeUrl(resultado)).toContain('/login');
    expect(resultado.queryParams['returnUrl']).toBe('/mantenimientos?ver=3');
  });

  it('authGuard rechaza un token expirado', () => {
    iniciarSesion('ADMIN', -120);
    const resultado = ejecutar(authGuard) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultado)).toContain('/login');
    expect(resultado.queryParams['motivo']).toBe('expirada');
  });

  it('authGuard sin sesión previa pide iniciar sesión', () => {
    const resultado = ejecutar(authGuard) as UrlTree;
    expect(resultado.queryParams['motivo']).toBe('requerida');
  });

  it('guestGuard saca del login a un usuario autenticado', () => {
    iniciarSesion('USER');
    const resultado = TestBed.runInInjectionContext(() => guestGuard(ruta, estado('/login'))) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultado)).toBe('/dashboard');
  });

  it('rolGuard permite el rol requerido', async () => {
    iniciarSesion('ADMIN');
    expect(await resolver(ejecutar(rolGuard('ADMIN'), '/usuarios'))).toBe(true);
  });

  it('rolGuard envía a /acceso-denegado si el rol no alcanza', async () => {
    iniciarSesion('TECNICO');
    const resultado = (await resolver(ejecutar(rolGuard('ADMIN'), '/usuarios'))) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultado)).toBe('/acceso-denegado?ruta=%2Fusuarios');
  });

  it('rolGuard carga el perfil desde /auth/me si aún no está en memoria', async () => {
    iniciarSesion(null);
    const promesa = resolver(ejecutar(rolGuard('ADMIN'), '/usuarios'));

    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.url.endsWith('/auth/me'))
      .flush({ id: 7, nombre: 'Luis', correo: 'luis@fixora.com', rol: 'ADMIN' });

    expect(await promesa).toBe(true);
  });
});
