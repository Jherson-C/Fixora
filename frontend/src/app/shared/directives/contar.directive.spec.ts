import { textoNumero } from './contar.directive';

describe('ContarDirective: texto de números', () => {
  it('escribe enteros sin decimales', () => {
    expect(textoNumero(6)).toBe('6');
    expect(textoNumero(1465)).toBe('1465');
  });

  it('agrupa miles desde 10 000', () => {
    expect(textoNumero(24935)).toBe('24,935');
  });

  it('deja un decimal en valores no enteros', () => {
    expect(textoNumero(3.14159)).toBe('3.1');
  });
});
