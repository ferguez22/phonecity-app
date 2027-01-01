import { Component, computed, inject, input } from '@angular/core';
import { DatePipe } from '@angular/common';

import { EntradaHistorial } from '../../../core/services/historial.service';
import { PantallaService } from '../../../core/layout/pantalla.service';
import { colorHistorial, etiquetaHistorialCompleta } from '../../../core/estados/estados';

function diasEntre(a: unknown, b: unknown): number {
  const ta = new Date(String(a).replace(' ', 'T')).getTime();
  const tb = new Date(String(b).replace(' ', 'T')).getTime();
  if (Number.isNaN(ta) || Number.isNaN(tb)) return 0;
  return Math.max(0, Math.floor((tb - ta) / 86_400_000));
}

@Component({
  selector: 'app-historial-linea',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './historial-linea.component.html',
  styleUrl: './historial-linea.component.scss',
})
export class HistorialLineaComponent {
  readonly entradas = input<EntradaHistorial[]>([]);
  private readonly pantalla = inject(PantallaService);

  readonly formatoFecha = computed(() => (this.pantalla.esMovil() ? 'dd/MM HH:mm' : 'dd/MM/yy HH:mm'));

  readonly eventos = computed(() => {
    const hs = this.entradas();
    const ahora = new Date().toISOString();
    return hs.map((h, i) => {
      const sig = hs[i + 1];
      const dur = sig ? diasEntre(h.fecha, sig.fecha) : null;
      const edad = diasEntre(h.fecha, ahora);
      return {
        h,
        etiqueta: etiquetaHistorialCompleta(h),
        color: colorHistorial(h),
        duracion: dur === null ? null : dur === 0 ? '<1d' : `${dur}d`,
        edad: edad === 0 ? 'hoy' : `hace ${edad}d`,
      };
    });
  });
}
