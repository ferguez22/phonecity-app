import { Component, inject } from '@angular/core';

import { EjercicioModo, PreferenciasService } from '../../preferencias/preferencias.service';

@Component({
  selector: 'app-selector-ejercicio',
  standalone: true,
  template: `
    <div class="segmentado" role="radiogroup" aria-label="Líneas del tablero">
      @for (o of opciones; track o.valor) {
        <button
          type="button"
          role="radio"
          class="opcion"
          [class.activa]="prefs.ejercicioModo() === o.valor"
          [attr.aria-checked]="prefs.ejercicioModo() === o.valor"
          (click)="prefs.setEjercicioModo(o.valor)"
        >
          {{ o.texto }}
        </button>
      }
    </div>
  `,
  styles: `
    @use 'breakpoints' as *;

    :host {
      display: block;
    }

    .segmentado {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 2px;
      padding: 2px;
      border-radius: var(--radio-s);
      background: rgba(0, 0, 0, 0.05);
    }

    .opcion {
      min-height: 32px;
      padding: 0 var(--esp-2);
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--color-texto);
      font: inherit;
      font-size: 13px;
      white-space: nowrap;
      cursor: pointer;
      transition: background-color 150ms, transform 150ms;

      &:active {
        transform: scale(0.97);
      }

      &:focus-visible {
        outline: 3px solid var(--color-acento);
        outline-offset: -1px;
      }

      &.activa {
        background: var(--color-superficie);
        box-shadow: var(--sombra-1);
        font-weight: 600;
      }

      @include movil {
        min-height: 40px;
        font-size: 14px;
      }
    }
  `,
})
export class SelectorEjercicioComponent {
  readonly prefs = inject(PreferenciasService);

  readonly opciones: { valor: EjercicioModo; texto: string }[] = [
    { valor: 'todos', texto: 'Todos los años' },
    { valor: 'actual', texto: 'Solo este año' },
  ];
}
