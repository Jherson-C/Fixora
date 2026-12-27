import { HttpParams } from '@angular/common/http';
import { ErrorDemo, atender } from './demo-api';
import { BaseDemo, crearBase, fechaLocal } from './demo-bd';

const ADMIN = 'rquispe@fixora.edu.pe';
const TECNICO = 'rsalinas@fixora.edu.pe';
const USUARIO = 'jluna@fixora.edu.pe';

describe('API de la demo', () => {
  let bd: BaseDemo;
  const pedir = (correo: string | null, metodo: string, ruta: string, cuerpo?: unknown, params?: HttpParams): any =>
    atender(bd, { metodo, ruta, cuerpo, params, correo });
  const estadoError = (accion: () => unknown): number | null => {
    try {
      accion();
      return null;
    } catch (e) {
      return e instanceof ErrorDemo ? e.status : -1;
    }
  };

  beforeEach(() => (bd = crearBase()));

  it('responde todos los listados con sus relaciones resueltas', () => {
    for (const ruta of ['usuarios', 'tecnicos', 'categorias-infraestructura', 'infraestructuras', 'incidencias',
      'mantenimientos', 'materiales-usados', 'comentarios-incidencia', 'historial-estados']) {
      expect(pedir(ADMIN, 'GET', ruta).length).toBeGreaterThan(0);
    }
    expect(pedir(ADMIN, 'GET', 'mantenimientos/1').incidencia.infraestructura.categoria.nombre).toBe('Aulas');
  });

  it('traslada las fechas de ejemplo al día actual', () => {
    const base = crearBase(new Date(2030, 0, 15));
    expect(base.tablas.historial.at(-1)!.fechaCambio).toBe('2030-01-15T09:30:00');
  });

  it('aplica los permisos por rol', () => {
    expect(estadoError(() => pedir(null, 'GET', 'incidencias'))).toBe(401);
    expect(estadoError(() => pedir(TECNICO, 'GET', 'usuarios'))).toBe(403);
    expect(estadoError(() => pedir(TECNICO, 'DELETE', 'incidencias/1'))).toBe(403);
    // La 2 la reportó este usuario: puede editarla, pero no cambiar su estado.
    const propia = pedir(USUARIO, 'GET', 'incidencias/2');
    expect(pedir(USUARIO, 'PUT', 'incidencias/2', { ...propia, titulo: 'Nuevo' }).titulo).toBe('Nuevo');
    expect(estadoError(() => pedir(USUARIO, 'PUT', 'incidencias/2', { ...propia, estado: 'ABIERTA' }))).toBe(403);
    expect(estadoError(() => pedir(USUARIO, 'PUT', 'incidencias/1', pedir(USUARIO, 'GET', 'incidencias/1')))).toBe(403);
  });

  it('recorre el ciclo de una incidencia: reporte, orden, resolución y borrado', () => {
    const inc = pedir(USUARIO, 'POST', 'incidencias', { titulo: 'T', descripcion: 'D', infraestructura: { id: 1 } });
    expect(inc).toMatchObject({ id: 21, estado: 'ABIERTA', usuario: { correo: USUARIO } });

    const orden = {
      descripcion: 'O', estado: 'EN_EJECUCION', fechaInicio: fechaLocal(), fechaFin: null,
      incidencia: { id: 21 }, tecnico: { id: 2 },
    };
    const { id } = pedir(ADMIN, 'POST', 'mantenimientos', orden);
    expect(pedir(ADMIN, 'GET', 'incidencias/21').estado).toBe('EN_PROGRESO');
    expect(estadoError(() => pedir(ADMIN, 'POST', 'mantenimientos', orden))).toBe(422);
    expect(estadoError(() => pedir(ADMIN, 'DELETE', 'tecnicos/2'))).toBe(409);

    pedir(TECNICO, 'PUT', 'incidencias/21', { ...inc, estado: 'RESUELTA' });
    expect(pedir(ADMIN, 'GET', `mantenimientos/${id}`)).toMatchObject({ estado: 'COMPLETADO', fechaFin: expect.any(String) });
    expect(bd.tablas.historial.filter((h) => h.incidenciaId === 21).map((h) => h.estadoNuevo)).toEqual(['EN_PROGRESO', 'RESUELTA']);

    pedir(ADMIN, 'DELETE', 'incidencias/21');
    expect(estadoError(() => pedir(ADMIN, 'GET', `mantenimientos/${id}`))).toBe(404);
    expect(bd.tablas.historial.some((h) => h.incidenciaId === 21)).toBe(false);
  });

  it('borrar un usuario no deja relaciones rotas', () => {
    pedir(ADMIN, 'DELETE', 'usuarios/12');
    for (const ruta of ['incidencias', 'mantenimientos', 'materiales-usados', 'comentarios-incidencia', 'historial-estados']) {
      expect(() => pedir(ADMIN, 'GET', ruta)).not.toThrow();
    }
  });

  it('filtra y pagina las incidencias', () => {
    const pagina = (filtros: Record<string, string>) =>
      pedir(ADMIN, 'GET', 'incidencias/paginado', undefined, new HttpParams({ fromObject: { page: 0, size: 5, ...filtros } }));
    expect(pagina({}).page).toEqual({ size: 5, number: 0, totalElements: 20, totalPages: 4 });
    expect(pagina({}).content[0].id).toBe(20);
    expect(pagina({ q: 'INC-0007' }).content[0].id).toBe(7);
    expect(pagina({ asignacion: 'sin' }).page.totalElements).toBe(6);
    expect(pagina({ activas: 'true', usuarioId: '12' }).content.map((i: { id: number }) => i.id)).toEqual([19, 15, 5]);
  });

  it('registra una cuenta sin guardar la contraseña y permite entrar con ella', () => {
    pedir(null, 'POST', 'auth/register', { nombre: 'Ñusta', email: 'n@x.com', password: 'mi-clave-real' });
    expect(JSON.stringify(bd)).not.toContain('mi-clave-real');
    expect(pedir(null, 'POST', 'auth/login', { email: 'n@x.com', password: 'otra' }).access_token).toBeTruthy();
    expect(pedir('n@x.com', 'GET', 'auth/me')).toMatchObject({ nombre: 'Ñusta', rol: 'USER' });
    expect(estadoError(() => pedir(null, 'POST', 'auth/login', { email: 'nadie@x.com' }))).toBe(401);
  });
});
