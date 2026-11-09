import { TestBed } from '@angular/core/testing';
import { TokenStorageService } from './token-storage.service';

/** Construye un JWT de prueba (firma irrelevante: el frontend no la verifica). */
export function jwtDePrueba(segundosDeVida: number): string {
  const b64 = (o: object) =>
    btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const exp = Math.floor(Date.now() / 1000) + segundosDeVida;
  return `${b64({ alg: 'HS256' })}.${b64({ exp, email: 'ana@fixora.com' })}.firma`;
}

describe('TokenStorageService', () => {
  let servicio: TokenStorageService;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    servicio = TestBed.inject(TokenStorageService);
  });

  it('guarda en sessionStorage por defecto (se borra al cerrar la pestaña)', () => {
    const token = jwtDePrueba(3600);
    servicio.guardar(token, null, false);

    expect(sessionStorage.getItem('fixora.token')).toBe(token);
    expect(localStorage.getItem('fixora.token')).toBeNull();
    expect(servicio.obtener()).toBe(token);
  });

  it('usa localStorage solo con "mantener sesión iniciada"', () => {
    const token = jwtDePrueba(3600);
    servicio.guardar(token, null, true);

    expect(localStorage.getItem('fixora.token')).toBe(token);
    expect(sessionStorage.getItem('fixora.token')).toBeNull();
  });

  it('descarta y limpia un token expirado', () => {
    sessionStorage.setItem('fixora.token', jwtDePrueba(-60));
    sessionStorage.setItem('fixora.usuario', '{"nombre":"Ana"}');

    expect(servicio.obtener()).toBeNull();
    expect(sessionStorage.getItem('fixora.token')).toBeNull();
    expect(sessionStorage.getItem('fixora.usuario')).toBeNull();
  });

  it('rechaza tokens mal formados o sin exp', () => {
    expect(servicio.expirado('no-es-un-jwt')).toBe(true);
    const sinExp = `${btoa('{}')}.${btoa('{"email":"x"}')}.f`;
    expect(servicio.expirado(sinExp)).toBe(true);
  });

  it('lee los claims del token', () => {
    expect(servicio.claims(jwtDePrueba(60))?.email).toBe('ana@fixora.com');
  });
});
