import { normalizarCorreo } from './correo.util';

describe('normalizarCorreo', () => {
  it('convierte a minúsculas y quita los espacios de los extremos', () => {
    expect(normalizarCorreo('  Juan.Perez@Empresa.COM ')).toBe('juan.perez@empresa.com');
  });

  it('deja intacto un correo que ya está normalizado', () => {
    expect(normalizarCorreo('admin@fixora.com')).toBe('admin@fixora.com');
  });

  it('tolera cadenas vacías o con solo espacios', () => {
    expect(normalizarCorreo('')).toBe('');
    expect(normalizarCorreo('   ')).toBe('');
  });
});
