import { Incidencia } from './incidencia.model';
import { Tecnico } from './tecnico.model';

export interface Mantenimiento {
  id?: number;
  descripcion: string;
  fechaInicio: string;
  fechaFin?: string | null;
  estado: string;
  observaciones?: string | null;
  incidencia: Incidencia;
  tecnico: Tecnico;
}
