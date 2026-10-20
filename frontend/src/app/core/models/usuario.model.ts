export type Rol = 'USER' | 'TECNICO' | 'ADMIN';

export interface Usuario {
  id?: number;
  nombre: string;
  correo: string;
  rol?: Rol;
}
