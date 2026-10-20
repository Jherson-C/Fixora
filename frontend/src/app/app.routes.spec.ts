import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('rutas de la aplicación', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  it('redirige a /login cuando no hay sesión', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/dashboard');

    expect(router.url).toBe('/login');
  });

  it('renderiza el formulario de acceso en /login', async () => {
    const harness = await RouterTestingHarness.create('/login');
    const texto = harness.routeNativeElement?.textContent ?? '';

    expect(texto).toContain('Acceso al Centro de Mando');
    expect(harness.routeNativeElement?.querySelector('form')).toBeTruthy();
  });

  it('redirige rutas desconocidas al dashboard', async () => {
    localStorage.setItem('fixora.token', 'token-de-prueba');
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/ruta-inexistente');

    expect(router.url).toBe('/dashboard');
  });
});
