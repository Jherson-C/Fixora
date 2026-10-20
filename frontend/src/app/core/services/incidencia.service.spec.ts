import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Incidencia } from '../models/incidencia.model';
import { Infraestructura } from '../models/infraestructura.model';
import { IncidenciaService } from './incidencia.service';

describe('IncidenciaService', () => {
  let servicio: IncidenciaService;
  let http: HttpTestingController;

  const incidencia: Incidencia = {
    titulo: 'Fallo de red',
    descripcion: 'Sin conectividad en el rack',
    estado: 'ABIERTA',
    infraestructura: { id: 1 } as Infraestructura,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(IncidenciaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista las incidencias con GET', () => {
    servicio.listar().subscribe((datos) => expect(datos).toEqual([]));

    const peticion = http.expectOne(`${environment.apiBaseUrl}/incidencias`);
    expect(peticion.request.method).toBe('GET');
    peticion.flush([]);
  });

  it('crea con POST, actualiza con PUT y elimina con DELETE', () => {
    servicio.crear(incidencia).subscribe();
    const alta = http.expectOne(`${environment.apiBaseUrl}/incidencias`);
    expect(alta.request.method).toBe('POST');
    expect(alta.request.body).toEqual(incidencia);
    alta.flush({ id: 10, ...incidencia });

    servicio.actualizar(10, incidencia).subscribe();
    const edicion = http.expectOne(`${environment.apiBaseUrl}/incidencias/10`);
    expect(edicion.request.method).toBe('PUT');
    edicion.flush({ id: 10, ...incidencia });

    servicio.eliminar(10).subscribe();
    const baja = http.expectOne(`${environment.apiBaseUrl}/incidencias/10`);
    expect(baja.request.method).toBe('DELETE');
    baja.flush(null);
  });

  it('consulta una incidencia por id', () => {
    servicio.obtener(7).subscribe();

    const peticion = http.expectOne(`${environment.apiBaseUrl}/incidencias/7`);
    expect(peticion.request.method).toBe('GET');
    peticion.flush({ id: 7, ...incidencia });
  });
});
