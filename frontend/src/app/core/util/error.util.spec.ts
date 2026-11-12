import { HttpErrorResponse } from '@angular/common/http';
import { extraerMensajeError } from './error.util';

describe('extraerMensajeError', () => {
  it('prioriza los detalles de validación enviados por el backend', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        details: {
          titulo: 'El título es obligatorio',
          estado: 'El estado es obligatorio',
        },
      },
    });

    expect(extraerMensajeError(error)).toBe(
      'El título es obligatorio · El estado es obligatorio',
    );
  });

  it('usa el mensaje de negocio cuando no hay detalles por campo', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { message: 'El correo ya se encuentra registrado' },
    });

    expect(extraerMensajeError(error)).toBe('El correo ya se encuentra registrado');
  });

  it('traduce los estados HTTP sin cuerpo', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(extraerMensajeError(error)).toContain('No se pudo conectar');
  });

  it('devuelve un mensaje genérico para errores desconocidos', () => {
    expect(extraerMensajeError(new Error('boom'))).toBe('Ocurrió un error inesperado.');
  });
});
