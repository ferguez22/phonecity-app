import { Injectable, signal } from '@angular/core';

import { nombreCorto, telefonoCorto } from '../utils/privacidad.util';

const CLAVE_PROTEGER = 'phonecity_proteger_clientes';

function leerProteger(): boolean {
  try {
    return localStorage.getItem(CLAVE_PROTEGER) !== 'no';
  } catch {
    return true;
  }
}

@Injectable({ providedIn: 'root' })
export class PrivacidadService {
  private readonly _proteger = signal<boolean>(leerProteger());
  readonly proteger = this._proteger.asReadonly();

  setProteger(valor: boolean): void {
    this._proteger.set(valor);
    try {
      localStorage.setItem(CLAVE_PROTEGER, valor ? 'si' : 'no');
    } catch {}
  }

  readonly nombre = (nombre: string | null | undefined): string | null =>
    this._proteger() ? nombreCorto(nombre) : nombre ?? null;

  readonly telefono = (telefono: string | null | undefined): string | null =>
    this._proteger() ? telefonoCorto(telefono) : telefono ?? null;
}
