import { Component, computed, input } from '@angular/core';

import { Linea } from '../../../core/models/linea.model';
import { pasosDe } from '../../../core/estados/estados';

@Component({
  selector: 'app-progreso-estado',
  standalone: true,
  templateUrl: './progreso-estado.component.html',
  styleUrl: './progreso-estado.component.scss',
})
export class ProgresoEstadoComponent {
  readonly linea = input.required<Linea>();
  readonly pasos = computed(() => pasosDe(this.linea()));
}
