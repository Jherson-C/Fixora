import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { UsuarioService } from './usuario.service';

describe('UsuarioService', () => {
  let servicio: UsuarioService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(UsuarioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('registra la cuenta con el correo normalizado', () => {
    servicio
      .registrar({ nombre: 'Ana', email: 'Ana@Empresa.COM', password: 'secreta' })
      .subscribe();

    const peticion = http.expectOne(`${environment.apiBaseUrl}/auth/register`);
    expect(peticion.request.body.email).toBe('ana@empresa.com');
    peticion.flush({ access_token: 'token' });
  });

  it('actualiza el usuario con el correo normalizado', () => {
    servicio
      .actualizar(3, {
        id: 3,
        nombre: 'Ana',
        correo: ' Ana@Empresa.COM ',
        rol: 'TECNICO',
      })
      .subscribe();

    const peticion = http.expectOne(`${environment.apiBaseUrl}/usuarios/3`);
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body.correo).toBe('ana@empresa.com');
    expect(peticion.request.body.rol).toBe('TECNICO');
    peticion.flush({ id: 3 });
  });
});
