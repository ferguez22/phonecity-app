import { Injectable, signal } from '@angular/core';

export type DivisorModo = 'todos' | 'solo_todo' | 'off';

export type EjercicioModo = 'todos' | 'actual';

const CLAVE_DIVISOR = 'phonecity_divisor_modo';
const CLAVE_EJERCICIO = 'phonecity_ejercicio_modo';

function leerDivisorModo(): DivisorModo {
  try {
    const v = localStorage.getItem(CLAVE_DIVISOR);
    if (v === 'todos' || v === 'solo_todo' || v === 'off') return v;
  } catch {}
  return 'solo_todo';
}

function leerEjercicioModo(): EjercicioModo {
  try {
    return localStorage.getItem(CLAVE_EJERCICIO) === 'actual' ? 'actual' : 'todos';
  } catch {
    return 'todos';
  }
}

@Injectable({ providedIn: 'root' })
export class PreferenciasService {
  private readonly _divisorModo = signal<DivisorModo>(leerDivisorModo());
  readonly divisorModo = this._divisorModo.asReadonly();

  private readonly _ejercicioModo = signal<EjercicioModo>(leerEjercicioModo());
  readonly ejercicioModo = this._ejercicioModo.asReadonly();

  setEjercicioModo(modo: EjercicioModo): void {
    this._ejercicioModo.set(modo);
    try {
      localStorage.setItem(CLAVE_EJERCICIO, modo);
    } catch {}
  }

  setDivisorModo(modo: DivisorModo): void {
    this._divisorModo.set(modo);
    try {
      localStorage.setItem(CLAVE_DIVISOR, modo);
    } catch {}
  }
}
