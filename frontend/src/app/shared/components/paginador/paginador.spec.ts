import { signal } from '@angular/core';
import { Paginador, PaginadorServidor } from './paginador.component';

describe('Paginador', () => {
  it('pagina una lista en cliente', () => {
    const lista = signal(Array.from({ length: 23 }, (_, i) => i + 1));
    const p = new Paginador(lista, 10);

    expect(p.paginas()).toBe(3);
    expect(p.items()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    p.ir(3);
    expect(p.items()).toEqual([21, 22, 23]);
    expect(p.desde()).toBe(21);
    expect(p.hasta()).toBe(23);
  });

  it('usa la respuesta del backend en modo servidor (página 0-based)', () => {
    const p = new PaginadorServidor(10);
    p.aplicar({ content: [], page: { size: 10, number: 0, totalElements: 57, totalPages: 6 } });

    expect(p.paginas()).toBe(6);
    p.ir(4);
    expect(p.paginaApi()).toBe(3);
    expect(p.desde()).toBe(31);
    expect(p.hasta()).toBe(40);
  });

  it('cambiar el tamaño de página vuelve a la primera', () => {
    const p = new PaginadorServidor(10);
    p.aplicar({ content: [], page: { size: 10, number: 0, totalElements: 100, totalPages: 10 } });
    p.ir(5);
    p.cambiarTamano(50);

    expect(p.pagina()).toBe(1);
    expect(p.paginas()).toBe(2);
  });

  it('retrocede si la página pedida ya no existe (p. ej. tras eliminar)', () => {
    const p = new PaginadorServidor(10);
    p.ir(3);
    p.aplicar({ content: [], page: { size: 10, number: 2, totalElements: 20, totalPages: 2 } });
    expect(p.pagina()).toBe(2);
  });

  it('muestra huecos en paginaciones largas', () => {
    const p = new PaginadorServidor(10);
    p.aplicar({ content: [], page: { size: 10, number: 0, totalElements: 300, totalPages: 30 } });
    p.ir(15);
    expect(p.botones()).toEqual([1, 0, 14, 15, 16, 0, 30]);
  });
});
