import { CategoriaInfraestructura } from '../core/models/categoria-infraestructura.model';
import { ComentarioIncidencia } from '../core/models/comentario-incidencia.model';
import { HistorialEstado } from '../core/models/historial-estado.model';
import { Incidencia } from '../core/models/incidencia.model';
import { Infraestructura } from '../core/models/infraestructura.model';
import { Mantenimiento } from '../core/models/mantenimiento.model';
import { MaterialUsado } from '../core/models/material-usado.model';
import { Tecnico } from '../core/models/tecnico.model';
import { Usuario } from '../core/models/usuario.model';
import { DIA_BASE, SEMILLA } from './demo-semilla';

/** Filas como en la BD: las relaciones se guardan por id y se resuelven al responder. */
type Fila<T, Relaciones extends keyof T = never> = Omit<T, Relaciones | 'id'> & { id: number };

export type FilaUsuario = Fila<Usuario>;
export type FilaTecnico = Fila<Tecnico>;
export type FilaCategoria = Fila<CategoriaInfraestructura>;
export type FilaInfraestructura = Fila<Infraestructura, 'categoria'> & { categoriaId: number };
export type FilaIncidencia = Fila<Incidencia, 'usuario' | 'infraestructura'> & {
  usuarioId: number;
  infraestructuraId: number;
};
export type FilaMantenimiento = Fila<Mantenimiento, 'incidencia' | 'tecnico'> & {
  incidenciaId: number;
  tecnicoId: number;
};
export type FilaMaterial = Fila<MaterialUsado, 'mantenimiento'> & { mantenimientoId: number };
export type FilaComentario = Fila<ComentarioIncidencia, 'incidencia' | 'autor'> & {
  incidenciaId: number;
  autorId: number;
};
export type FilaHistorial = Fila<HistorialEstado, 'incidencia' | 'usuarioQueCambio'> & {
  incidenciaId: number;
  usuarioQueCambioId: number;
};

export interface TablasDemo {
  usuarios: FilaUsuario[];
  tecnicos: FilaTecnico[];
  categorias: FilaCategoria[];
  infraestructuras: FilaInfraestructura[];
  incidencias: FilaIncidencia[];
  mantenimientos: FilaMantenimiento[];
  materiales: FilaMaterial[];
  comentarios: FilaComentario[];
  historial: FilaHistorial[];
}

export interface BaseDemo {
  tablas: TablasDemo;
  /** Último id usado: como en la BD real, un id borrado no se reutiliza. */
  ultimoId: Record<keyof TablasDemo, number>;
}

const CLAVE_BD = 'fixora.demo.bd';

/** Respaldo cuando el navegador bloquea localStorage: los cambios duran hasta recargar. */
let enMemoria: BaseDemo | null = null;

const dos = (n: number) => String(n).padStart(2, '0');

/** Fecha local sin zona (LocalDateTime del backend). */
export function fechaLocal(d = new Date()): string {
  return (
    `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}` +
    `T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`
  );
}

/** Copia la semilla trasladando sus fechas para que la actividad parezca reciente. */
export function crearBase(hoy = new Date()): BaseDemo {
  const base = new Date(`${DIA_BASE}T00:00:00`);
  const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const dias = Math.round((inicioHoy.getTime() - base.getTime()) / 86_400_000);
  const trasladar = (_clave: string, valor: unknown) => {
    if (typeof valor !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(valor)) {
      return valor;
    }
    const fecha = new Date(valor);
    fecha.setDate(fecha.getDate() + dias);
    return fechaLocal(fecha);
  };
  const tablas = JSON.parse(JSON.stringify(SEMILLA), trasladar) as TablasDemo;
  const ultimoId = Object.fromEntries(
    Object.entries(tablas).map(([tabla, filas]) => [tabla, filas.length]),
  ) as BaseDemo['ultimoId'];
  return { tablas, ultimoId };
}

export function cargarBase(): BaseDemo {
  try {
    const guardada = localStorage.getItem(CLAVE_BD);
    if (guardada) {
      return JSON.parse(guardada) as BaseDemo;
    }
  } catch {
    // Almacenamiento bloqueado o datos dañados: se usa la copia en memoria o la semilla.
  }
  const base = enMemoria ? structuredClone(enMemoria) : crearBase();
  guardarBase(base);
  return base;
}

export function guardarBase(base: BaseDemo): void {
  enMemoria = base;
  try {
    localStorage.setItem(CLAVE_BD, JSON.stringify(base));
  } catch {
    // Sin almacenamiento, la copia en memoria mantiene la demo funcionando.
  }
}

export function borrarBase(): void {
  enMemoria = null;
  try {
    localStorage.removeItem(CLAVE_BD);
  } catch {
    // Nada guardado que borrar.
  }
}
