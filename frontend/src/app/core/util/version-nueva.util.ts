const CLAVE = 'fixora.recarga';
const ESPERA_MS = 30_000;

/** Falló la descarga de una vista (Chrome, Firefox y Safari usan textos distintos). */
export function esFalloDeCarga(error: unknown): boolean {
  const texto = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|importing a module script failed/i.test(texto);
}

/**
 * Tras publicar una versión, los archivos de la anterior dejan de existir y una
 * pestaña ya abierta no puede cargar más vistas: se recarga en la ruta pedida.
 * Devuelve false si ya se recargó hace poco, para no entrar en un bucle.
 */
export function recargarSiFaltaVista(
  error: unknown,
  url: string,
  recargar: (url: string) => void = (destino) => location.assign(destino),
): boolean {
  if (!esFalloDeCarga(error)) {
    return false;
  }
  try {
    if (Date.now() - Number(sessionStorage.getItem(CLAVE) ?? 0) < ESPERA_MS) {
      return false;
    }
    sessionStorage.setItem(CLAVE, String(Date.now()));
  } catch {
    // Sin almacenamiento no se puede evitar el bucle: no se recarga.
    return false;
  }
  recargar(url);
  return true;
}
