/**
 * Escala "redonda" para ejes: máximo y marcas en pasos de 1, 2 o 5 × 10ⁿ.
 * escalaRedonda(37) → { max: 40, marcas: [0, 10, 20, 30, 40] }
 */
export function escalaRedonda(valorMaximo: number, marcasDeseadas = 4): { max: number; marcas: number[] } {
  if (valorMaximo <= 0) {
    return { max: marcasDeseadas, marcas: Array.from({ length: marcasDeseadas + 1 }, (_, i) => i) };
  }
  const paso0 = valorMaximo / marcasDeseadas;
  const potencia = 10 ** Math.floor(Math.log10(paso0));
  const base = paso0 / potencia;
  const paso = Math.max(1, (base <= 1 ? 1 : base <= 2 ? 2 : base <= 5 ? 5 : 10) * potencia);
  const max = Math.ceil(valorMaximo / paso) * paso;
  const marcas: number[] = [];
  for (let v = 0; v <= max + paso / 2; v += paso) {
    marcas.push(Math.round(v));
  }
  return { max, marcas };
}

/**
 * Curva monótona (Fritsch–Carlson) por los puntos dados: suave y sin
 * sobrepasar los valores reales (nunca baja de cero si los datos no lo hacen).
 */
export function curvaMonotona(puntos: [number, number][]): string {
  const n = puntos.length;
  if (n === 0) {
    return '';
  }
  if (n === 1) {
    return `M${puntos[0][0]},${puntos[0][1]}`;
  }
  const dx: number[] = [];
  const pendiente: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(puntos[i + 1][0] - puntos[i][0]);
    pendiente.push((puntos[i + 1][1] - puntos[i][1]) / dx[i]);
  }
  const tangente: number[] = [pendiente[0]];
  for (let i = 1; i < n - 1; i++) {
    tangente.push(pendiente[i - 1] * pendiente[i] <= 0 ? 0 : (pendiente[i - 1] + pendiente[i]) / 2);
  }
  tangente.push(pendiente[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (pendiente[i] === 0) {
      tangente[i] = 0;
      tangente[i + 1] = 0;
      continue;
    }
    const a = tangente[i] / pendiente[i];
    const b = tangente[i + 1] / pendiente[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      tangente[i] = t * a * pendiente[i];
      tangente[i + 1] = t * b * pendiente[i];
    }
  }
  let d = `M${puntos[0][0]},${puntos[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = puntos[i];
    const [x1, y1] = puntos[i + 1];
    const c = dx[i] / 3;
    d += ` C${x0 + c},${y0 + tangente[i] * c} ${x1 - c},${y1 - tangente[i + 1] * c} ${x1},${y1}`;
  }
  return d;
}
