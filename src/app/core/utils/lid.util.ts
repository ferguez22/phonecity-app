export interface ConLid {
  ejercicio: number;
  numero: number;
}

export interface ReferenciaLid {
  ejercicio: number | null;
  numero: number;
}

export function lidConAnio(l: ConLid): string {
  return `L${String(l.ejercicio).slice(-2)}-${l.numero}`;
}

export function lid(l: ConLid): string {
  return `L-${l.numero}`;
}

export function leerLid(texto: string): ReferenciaLid | null {
  const t = texto.trim().toUpperCase();
  const conAnio = /^L?(\d{2})-(\d+)$/.exec(t);
  if (conAnio) return { ejercicio: 2000 + Number(conAnio[1]), numero: Number(conAnio[2]) };
  const sinAnio = /^(?:L-?)?(\d+)$/.exec(t);
  return sinAnio ? { ejercicio: null, numero: Number(sinAnio[1]) } : null;
}
