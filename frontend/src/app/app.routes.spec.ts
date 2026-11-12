import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

/** JWT sin firma válida pero con un claim exp futuro (el guard solo valida exp). */
function jwtVigente(segundos: number): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  const exp = Math.floor(Date.now() / 1000) + segundos;
  return `${b64({ alg: 'HS256' })}.${b64({ exp })}.firma`;
}

describe('rutas de la aplicación', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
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

    // El guard conserva la ruta pedida para volver tras iniciar sesión.
    expect(router.url).toMatch(/^\/login\?/);
    expect(router.url).toContain('returnUrl=%2Fdashboard');
  });

  it('renderiza el formulario de acceso en /login', async () => {
    const harness = await RouterTestingHarness.create('/login');
    const texto = harness.routeNativeElement?.textContent ?? '';

    expect(texto).toContain('Centro de Mando');
    expect(harness.routeNativeElement?.querySelector('form')).toBeTruthy();
  });

  it('renderiza la página de restablecimiento sin sesión', async () => {
    const harness = await RouterTestingHarness.create('/restablecer');
    const texto = harness.routeNativeElement?.textContent ?? '';

    expect(texto).toContain('Nueva contraseña');
    expect(texto).toContain('Volver al inicio de sesión');
  });

  it('redirige rutas desconocidas al dashboard', async () => {
    // El guard valida el claim exp: hace falta un JWT vigente.
    sessionStorage.setItem('fixora.token', jwtVigente(3600));
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/ruta-inexistente');

    expect(router.url).toBe('/dashboard');
  });
});
