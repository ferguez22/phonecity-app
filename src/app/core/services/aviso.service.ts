import { Injectable, signal } from '@angular/core';

const DURACION_MS = 4000;

@Injectable({ providedIn: 'root' })
export class AvisoService {
  readonly mensaje = signal<string | null>(null);
  private temporizador: ReturnType<typeof setTimeout> | null = null;

  mostrar(texto: string): void {
    this.mensaje.set(texto);
    if (this.temporizador) clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.cerrar(), DURACION_MS);
  }

  cerrar(): void {
    if (this.temporizador) clearTimeout(this.temporizador);
    this.temporizador = null;
    this.mensaje.set(null);
  }
}
