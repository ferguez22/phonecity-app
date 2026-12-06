import { Component, inject } from '@angular/core';

import { PrivacidadService } from '../../preferencias/privacidad.service';

@Component({
  selector: 'app-interruptor-privacidad',
  standalone: true,
  template: `
    <label class="fila">
      <span class="texto">Privacidad de clientes</span>
      <button
        type="button"
        role="switch"
        class="switch"
        [class.activo]="privacidad.proteger()"
        [attr.aria-checked]="privacidad.proteger()"
        aria-label="Privacidad de clientes"
        (click)="privacidad.setProteger(!privacidad.proteger())"
      >
        <span class="switch-bola"></span>
      </button>
    </label>
  `,
  styles: `
    @use 'breakpoints' as *;

    :host {
      display: block;
    }

    .fila {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--esp-3);
      margin: 0;
      cursor: pointer;
    }

    .texto {
      color: var(--color-texto);
      font-size: 13px;
      line-height: 1.3;

      @include movil {
        font-size: 14px;
      }
    }

    .switch {
      position: relative;
      flex-shrink: 0;
      width: 51px;
      height: 31px;
      padding: 0;
      border: 0;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.12);
      cursor: pointer;
      transition: background-color 150ms;

      &:focus-visible {
        outline: 3px solid var(--color-acento);
        outline-offset: 2px;
      }

      &.activo {
        background: var(--color-acento);

        .switch-bola {
          transform: translateX(20px);
        }
      }
    }

    .switch-bola {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 27px;
      height: 27px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
      transition: transform 150ms var(--curva-ios);
    }
  `,
})
export class InterruptorPrivacidadComponent {
  readonly privacidad = inject(PrivacidadService);
}
