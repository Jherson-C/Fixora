import { Usuario } from '../models/usuario.model';

/**
 * Catálogos de valores utilizados por los formularios y badges de la interfaz.
 * Coinciden con los valores aceptados por el backend (String sin enum estricto).
 */
export const ESTADOS_INCIDENCIA = [
  'ABIERTA',
  'EN_PROGRESO',
  'PENDIENTE',
  'RESUELTA',
  'CERRADA',
] as const;

export const ESTADOS_MANTENIMIENTO = [
  'PROGRAMADO',
  'EN_EJECUCION',
  'EN_PROGRESO',
  'COMPLETADO',
  'CANCELADO',
] as const;

export const ESTADOS_INFRAESTRUCTURA = [
  'ACTIVO',
  'INACTIVO',
  'MANTENIMIENTO',
  'CRITICO',
] as const;

export function nombreCompleto(usuario?: Usuario | null): string {
  return usuario?.nombre?.trim() || '—';
}
