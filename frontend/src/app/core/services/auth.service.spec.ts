import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let servicio: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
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
});
