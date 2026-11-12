import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let servicio: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        // logout() navega a /login.
        provideRouter([{ path: 'login', children: [] }]),
      ],
    });
    servicio = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envía el correo normalizado al iniciar sesión', () => {
    servicio.login({ email: '  Juan@Empresa.COM ', password: 'secreta' }).subscribe();

    const peticion = http.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(peticion.request.body.email).toBe('juan@empresa.com');
    expect(peticion.request.body.password).toBe('secreta');
    peticion.flush({ access_token: 'token' });
  });

  it('envía el correo normalizado al registrarse', () => {
    servicio
      .register({ nombre: 'Juan', email: 'Juan@Empresa.COM', password: 'secreta' })
      .subscribe();

    const peticion = http.expectOne(`${environment.apiBaseUrl}/auth/register`);
    expect(peticion.request.body.email).toBe('juan@empresa.com');
    peticion.flush({ access_token: 'token' });
  });

  it('guarda el access token y el refresh token al iniciar sesión', () => {
    servicio.login({ email: 'juan@empresa.com', password: 'secreta' }).subscribe();

    http
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ access_token: 'access-1', refresh_token: 'refresh-1' });

    // Sin "mantener sesión" la sesión vive solo en la pestaña (sessionStorage).
    expect(sessionStorage.getItem('fixora.token')).toBe('access-1');
    expect(sessionStorage.getItem('fixora.refresh')).toBe('refresh-1');
    expect(localStorage.getItem('fixora.token')).toBeNull();
  });

  it('con "mantener sesión" guarda los tokens en localStorage', () => {
    servicio.login({ email: 'juan@empresa.com', password: 'secreta' }, true).subscribe();

    http
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ access_token: 'access-1', refresh_token: 'refresh-1' });

    expect(localStorage.getItem('fixora.token')).toBe('access-1');
    expect(localStorage.getItem('fixora.refresh')).toBe('refresh-1');
  });

  it('renueva el token enviando el refresh token', () => {
    servicio.login({ email: 'juan@empresa.com', password: 'secreta' }).subscribe();
    http
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ access_token: 'access-1', refresh_token: 'refresh-1' });

    servicio.refrescarToken().subscribe((respuesta) => {
      expect(respuesta.access_token).toBe('access-2');
    });

    const peticion = http.expectOne(`${environment.apiBaseUrl}/auth/refresh`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ refresh_token: 'refresh-1' });
    peticion.flush({ access_token: 'access-2', refresh_token: 'refresh-2' });

    expect(sessionStorage.getItem('fixora.token')).toBe('access-2');
    expect(sessionStorage.getItem('fixora.refresh')).toBe('refresh-2');
  });

  it('notifica al servidor y elimina los tokens al cerrar sesión', () => {
    servicio.login({ email: 'juan@empresa.com', password: 'secreta' }).subscribe();
    http
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ access_token: 'access-1', refresh_token: 'refresh-1' });

    servicio.logout();

    http
      .expectOne(`${environment.apiBaseUrl}/auth/logout`)
      .flush({ message: 'Sesión cerrada correctamente.' });

    expect(sessionStorage.getItem('fixora.token')).toBeNull();
    expect(sessionStorage.getItem('fixora.refresh')).toBeNull();
    expect(servicio.autenticado()).toBe(false);
  });

  it('envía el correo normalizado al solicitar la recuperación', () => {
    servicio.recuperarPassword('  Juan@Empresa.COM ').subscribe();

    const peticion = http.expectOne(`${environment.apiBaseUrl}/auth/recover`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ email: 'juan@empresa.com' });
    peticion.flush(null);
  });

  it('envía el token y la nueva contraseña al restablecer', () => {
    servicio.restablecerPassword('token-recuperacion', 'nueva-clave').subscribe();

    const peticion = http.expectOne(`${environment.apiBaseUrl}/auth/reset-password`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({
      accessToken: 'token-recuperacion',
      password: 'nueva-clave',
    });
    peticion.flush(null);
  });
});
