import { recargarSiFaltaVista } from './version-nueva.util';

describe('recargarSiFaltaVista', () => {
  const fallo = new TypeError('Failed to fetch dynamically imported module: https://x/chunk-A.js');
  let destinos: string[];
  const recargar = (url: string) => destinos.push(url);

  beforeEach(() => {
    sessionStorage.clear();
    destinos = [];
  });

  it('recarga en la ruta pedida una sola vez', () => {
    expect(recargarSiFaltaVista(fallo, '/dashboard', recargar)).toBe(true);
    expect(recargarSiFaltaVista(fallo, '/dashboard', recargar)).toBe(false);
    expect(destinos).toEqual(['/dashboard']);
  });

  it('ignora otros errores', () => {
    expect(recargarSiFaltaVista(new Error('otro'), '/dashboard', recargar)).toBe(false);
    expect(destinos).toEqual([]);
  });
});
