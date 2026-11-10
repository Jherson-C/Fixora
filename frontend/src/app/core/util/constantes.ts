import { Usuario } from '../models/usuario.model';

/**
 * Catálogos de estados usados por formularios, filtros y badges.
 * La BD guarda `estado` como varchar libre, así que el frontend es quien
 * normaliza los valores permitidos y su presentación.
 */
export type Tono = 'azul' | 'verde' | 'ambar' | 'rojo' | 'violeta' | 'gris' | 'cian';

/**
 * Clases de Tailwind por tono. Se escriben completas (no concatenadas) para
 * que el escáner de Tailwind las detecte y genere.
 */
export interface ClasesTono {
  /** Pastilla: fondo suave + texto + borde. */
  badge: string;
  /** Punto o barra sólida. */
  dot: string;
  /** Recuadro de icono. */
  tile: string;
  /** Texto de acento. */
  text: string;
  /** Tarjeta de opción seleccionada. */
  selected: string;
}

export const TONOS: Record<Tono, ClasesTono> = {
  azul: {
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    dot: 'bg-indigo-500',
    tile: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    text: 'text-indigo-600',
    selected: 'bg-indigo-50 ring-2 ring-indigo-500',
  },
  verde: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
    tile: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    text: 'text-emerald-600',
    selected: 'bg-emerald-50 ring-2 ring-emerald-500',
  },
  ambar: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-200',
    dot: 'bg-amber-500',
    tile: 'bg-amber-50 text-amber-600 ring-amber-100',
    text: 'text-amber-600',
    selected: 'bg-amber-50 ring-2 ring-amber-500',
  },
  rojo: {
    badge: 'bg-red-50 text-red-700 ring-red-200',
    dot: 'bg-red-500',
    tile: 'bg-red-50 text-red-600 ring-red-100',
    text: 'text-red-600',
    selected: 'bg-red-50 ring-2 ring-red-500',
  },
  violeta: {
    badge: 'bg-violet-50 text-violet-700 ring-violet-200',
    dot: 'bg-violet-500',
    tile: 'bg-violet-50 text-violet-600 ring-violet-100',
    text: 'text-violet-600',
    selected: 'bg-violet-50 ring-2 ring-violet-500',
  },
  gris: {
    badge: 'bg-slate-100 text-slate-600 ring-slate-300/50',
    dot: 'bg-slate-400',
    tile: 'bg-slate-100 text-slate-500 ring-slate-300/50',
    text: 'text-slate-500',
    selected: 'bg-slate-100 ring-2 ring-slate-500',
  },
  cian: {
    badge: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
    dot: 'bg-cyan-500',
    tile: 'bg-cyan-50 text-cyan-600 ring-cyan-100',
    text: 'text-cyan-600',
    selected: 'bg-cyan-50 ring-2 ring-cyan-500',
  },
};

/** Color CSS de cada tono, para marcas de gráficos (SVG y barras). */
export const COLOR_TONO: Record<Tono, string> = {
  azul: 'var(--color-indigo-500)',
  verde: 'var(--color-emerald-500)',
  ambar: 'var(--color-amber-500)',
  rojo: 'var(--color-red-500)',
  violeta: 'var(--color-violet-500)',
  gris: 'var(--color-slate-400)',
  cian: 'var(--color-cyan-500)',
};

export function tono(t: Tono | null | undefined): ClasesTono {
  return TONOS[t ?? 'gris'] ?? TONOS.gris;
}

export interface EstadoMeta {
  valor: string;
  etiqueta: string;
  tono: Tono;
  descripcion?: string;
}

export const ESTADOS_INCIDENCIA: readonly EstadoMeta[] = [
  { valor: 'ABIERTA', etiqueta: 'Abierta', tono: 'rojo', descripcion: 'Reportada, sin atender' },
  { valor: 'EN_PROGRESO', etiqueta: 'En progreso', tono: 'azul', descripcion: 'Un técnico la está atendiendo' },
  { valor: 'PENDIENTE', etiqueta: 'Pendiente', tono: 'ambar', descripcion: 'En espera de repuestos o validación' },
  { valor: 'RESUELTA', etiqueta: 'Resuelta', tono: 'verde', descripcion: 'Solución aplicada' },
  { valor: 'CERRADA', etiqueta: 'Cerrada', tono: 'gris', descripcion: 'Verificada y archivada' },
];

export const ESTADOS_MANTENIMIENTO: readonly EstadoMeta[] = [
  { valor: 'PROGRAMADO', etiqueta: 'Programado', tono: 'violeta' },
  { valor: 'EN_EJECUCION', etiqueta: 'En ejecución', tono: 'azul' },
  { valor: 'COMPLETADO', etiqueta: 'Completado', tono: 'verde' },
  { valor: 'CANCELADO', etiqueta: 'Cancelado', tono: 'gris' },
];

export const ESTADOS_INFRAESTRUCTURA: readonly EstadoMeta[] = [
  { valor: 'ACTIVO', etiqueta: 'Operativo', tono: 'verde' },
  { valor: 'MANTENIMIENTO', etiqueta: 'En mantenimiento', tono: 'ambar' },
  { valor: 'CRITICO', etiqueta: 'Crítico', tono: 'rojo' },
  { valor: 'INACTIVO', etiqueta: 'Fuera de servicio', tono: 'gris' },
];

/** Valores heredados que pueden existir en la BD y deben seguir mostrándose bien. */
const ALIAS: Record<string, EstadoMeta> = {
  EN_PROGRESO_MANT: { valor: 'EN_PROGRESO', etiqueta: 'En ejecución', tono: 'azul' },
  RESUELTO: { valor: 'RESUELTO', etiqueta: 'Resuelto', tono: 'verde' },
  CERRADO: { valor: 'CERRADO', etiqueta: 'Cerrado', tono: 'gris' },
  ABIERTO: { valor: 'ABIERTO', etiqueta: 'Abierto', tono: 'rojo' },
};

const TODOS = [...ESTADOS_INCIDENCIA, ...ESTADOS_MANTENIMIENTO, ...ESTADOS_INFRAESTRUCTURA];

export function metaEstado(estado?: string | null): EstadoMeta {
  const valor = (estado || '').trim().toUpperCase();
  const encontrado = TODOS.find((e) => e.valor === valor) ?? ALIAS[valor];
  if (encontrado) {
    return encontrado;
  }
  return {
    valor,
    etiqueta: valor ? valor.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : '—',
    tono: 'gris',
  };
}

/** Incidencias que siguen requiriendo atención. */
export const ESTADOS_INCIDENCIA_CERRADOS = ['RESUELTA', 'RESUELTO', 'CERRADA', 'CERRADO'];
export function incidenciaActiva(estado?: string | null): boolean {
  return !ESTADOS_INCIDENCIA_CERRADOS.includes((estado || '').toUpperCase());
}

/** Mantenimientos que aún consumen capacidad del técnico. */
export function mantenimientoActivo(estado?: string | null): boolean {
  return ['PROGRAMADO', 'EN_EJECUCION', 'EN_PROGRESO'].includes((estado || '').toUpperCase());
}

export function nombreCompleto(usuario?: Usuario | null): string {
  return usuario?.nombre?.trim() || '—';
}

export function iniciales(texto?: string | null): string {
  const partes = (texto || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) {
    return '?';
  }
  if (partes.length === 1) {
    return partes[0].slice(0, 2).toUpperCase();
  }
  return (partes[0][0] + partes[1][0]).toUpperCase();
}

/** Color estable para avatares a partir de un texto. */
export function tonoAvatar(texto?: string | null): Tono {
  const tonos: Tono[] = ['azul', 'violeta', 'verde', 'ambar', 'cian', 'rojo'];
  const suma = [...(texto || '')].reduce((t, c) => t + c.charCodeAt(0), 0);
  return tonos[suma % tonos.length];
}

/** Código legible para un registro: INC-0042. */
export function codigo(prefijo: string, id?: number | null): string {
  return id == null ? `${prefijo}-—` : `${prefijo}-${String(id).padStart(4, '0')}`;
}

/** Símbolo monetario para costos de materiales (costo_unitario). */
export const MONEDA = 'S/';

export function formatoMoneda(valor: number | null | undefined): string {
  const n = Number(valor ?? 0);
  return `${MONEDA} ${n.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
