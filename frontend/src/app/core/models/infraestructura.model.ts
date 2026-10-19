import { CategoriaInfraestructura } from './categoria-infraestructura.model';

export interface Infraestructura {
  id?: number;
  nombre: string;
  categoria: CategoriaInfraestructura;
  ubicacion: string;
  descripcion?: string | null;
  estado: string;
}
