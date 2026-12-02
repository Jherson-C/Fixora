import { HttpErrorResponse } from '@angular/common/http';

/**
 * Traduce las respuestas de error del backend (Spring Boot / GlobalExceptionHandler)
 * a un mensaje legible para el usuario.
 */
export function extraerMensajeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    // Sin respuesta (servidor caído o despertando): el cuerpo es el TypeError del navegador ("Failed to fetch").
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.';
    }
    const cuerpo = error.error;

    if (cuerpo && typeof cuerpo === 'object') {
      // Errores de validación: { details: { campo: "mensaje" } }
      if (cuerpo.details && typeof cuerpo.details === 'object') {
        const detalles = Object.values(cuerpo.details as Record<string, string>);
        if (detalles.length) {
          return detalles.join(' · ');
        }
      }
      // Errores de negocio: { message: "texto" }
      if (typeof cuerpo.message === 'string' && cuerpo.message.trim()) {
        return cuerpo.message;
      }
      if (typeof cuerpo.error === 'string' && cuerpo.error.trim()) {
        return cuerpo.error;
      }
    }

    if (typeof cuerpo === 'string' && cuerpo.trim()) {
      return cuerpo;
    }

    switch (error.status) {
      case 400:
        return 'Datos inválidos en la solicitud.';
      case 401:
        return 'Sesión no válida o expirada. Vuelve a iniciar sesión.';
      case 403:
        return 'No tienes permisos para realizar esta acción.';
      case 404:
        return 'El recurso solicitado no existe.';
      case 409:
        return 'La operación entra en conflicto con datos existentes.';
      case 422:
        return 'La operación no cumple una regla de negocio.';
      case 500:
        return 'Ocurrió un error inesperado en el servidor.';
      default:
        return `Error inesperado (${error.status}).`;
    }
  }

  return 'Ocurrió un error inesperado.';
}
