/**
 * Utilidades de fecha. El backend usa LocalDateTime (sin zona), por lo que se
 * envían y reciben cadenas "yyyy-MM-ddTHH:mm:ss" en hora local.
 */

function dos(n: number): string {
  return String(n).padStart(2, '0');
}

/** Fecha/hora actual en el formato que espera LocalDateTime. */
export function ahoraLocalIso(): string {
  const d = new Date();
  return (
    `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}` +
    `T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`
  );
}

/** Valor de un <input type="datetime-local"> → LocalDateTime. */
export function aApiDatetime(valor: string): string {
  return valor.length === 16 ? `${valor}:00` : valor;
}

/** LocalDateTime → valor de <input type="datetime-local">. */
export function aInputDatetime(valor?: string | null): string {
  return valor ? valor.slice(0, 16) : '';
}

export function aFecha(valor?: string | null): Date | null {
  if (!valor) {
    return null;
  }
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** "hace 5 min", "hace 3 h", "hace 2 d". */
export function haceCuanto(valor?: string | null): string {
  const fecha = aFecha(valor);
  if (!fecha) {
    return '—';
  }
  const seg = Math.round((Date.now() - fecha.getTime()) / 1000);
  if (seg < 60) {
    return 'hace un momento';
  }
  const min = Math.floor(seg / 60);
  if (min < 60) {
    return `hace ${min} min`;
  }
  const h = Math.floor(min / 60);
  if (h < 24) {
    return `hace ${h} h`;
  }
  const d = Math.floor(h / 24);
  if (d < 30) {
    return `hace ${d} d`;
  }
  return fecha.toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Horas entre dos LocalDateTime (null si falta alguno). */
export function horasEntre(inicio?: string | null, fin?: string | null): number | null {
  const a = aFecha(inicio);
  const b = aFecha(fin);
  if (!a || !b) {
    return null;
  }
  return (b.getTime() - a.getTime()) / 3_600_000;
}

/** 0.5 → "30 min", 26 → "1 d 2 h". */
export function formatoDuracion(horas: number | null): string {
  if (horas == null || Number.isNaN(horas) || horas < 0) {
    return '—';
  }
  if (horas < 1) {
    return `${Math.round(horas * 60)} min`;
  }
  if (horas < 24) {
    const h = Math.floor(horas);
    const m = Math.round((horas - h) * 60);
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  const d = Math.floor(horas / 24);
  const h = Math.round(horas - d * 24);
  return h ? `${d} d ${h} h` : `${d} d`;
}
