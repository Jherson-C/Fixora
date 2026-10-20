import { Incidencia } from './incidencia.model';
import { Usuario } from './usuario.model';

export interface ComentarioIncidencia {
  id?: number;
  incidencia: Incidencia;
  autor?: Usuario;
  contenidoTexto: string;
  fechaCreacion?: string;
}
