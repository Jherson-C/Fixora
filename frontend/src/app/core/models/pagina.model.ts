/**
 * Respuesta paginada del backend (Spring Data PagedModel):
 * { content: [...], page: { size, number, totalElements, totalPages } }
 * `number` empieza en 0.
 */
export interface Pagina<T> {
  content: T[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

/** Parámetros del listado paginado de incidencias (GET /api/incidencias/paginado). */
export interface FiltrosIncidencia {
  /** Página desde 0. */
  page: number;
  size: number;
  /** Ej. 'id,desc'. */
  sort?: string;
  q?: string;
  estado?: string;
  activas?: boolean;
  categoriaId?: number | null;
  infraestructuraId?: number | null;
  asignacion?: 'con' | 'sin' | '';
  /** Solo las reportadas por este usuario ("Mis incidencias"). */
  usuarioId?: number | null;
}
