/**
 * Normaliza un correo electrónico antes de enviarlo al backend.
 *
 * Supabase (autenticación) maneja los correos en minúsculas, mientras que la
 * tabla local `usuarios` los guarda tal como se escriben y la búsqueda es
 * sensible a mayúsculas. Si no se normaliza, el backend puede no encontrar la
 * ficha del usuario y dejarlo sin rol.
 */
export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase();
}
