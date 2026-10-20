import { Mantenimiento } from './mantenimiento.model';

export interface MaterialUsado {
  id?: number;
  mantenimiento: Mantenimiento;
  nombreMaterial: string;
  cantidad: number;
  costoUnitario?: number | null;
}
