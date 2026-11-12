import { Incidencia } from './incidencia.model';
import { Usuario } from './usuario.model';

export interface HistorialEstado {
  id?: number;
  incidencia: Incidencia;
  estadoAnterior: string;
  estadoNuevo: string;
  fechaCambio?: string;
  usuarioQueCambio?: Usuario;
}
