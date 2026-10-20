import { Usuario } from './usuario.model';
import { Infraestructura } from './infraestructura.model';

export interface Incidencia {
  id?: number;
  titulo: string;
  descripcion: string;
  estado: string;
  usuario?: Usuario;
  infraestructura: Infraestructura;
}
