export function diasDesde(fecha: string): number {
  return Math.floor((Date.now() - new Date(fecha).getTime()) / 86_400_000);
}

export function haceDias(fecha: string): string {
  const d = diasDesde(fecha);
  if (d <= 0) return 'hoy';
  return d === 1 ? 'hace 1 día' : `hace ${d} días`;
}
