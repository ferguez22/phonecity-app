import { Component, DestroyRef, ElementRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { IconoComponent } from '../icono/icono.component';
import { ENLACES } from '../navegacion';
import { SelectorDivisorComponent } from '../selector-divisor/selector-divisor.component';
import { SelectorEjercicioComponent } from '../selector-ejercicio/selector-ejercicio.component';
import { InterruptorPrivacidadComponent } from '../interruptor-privacidad/interruptor-privacidad.component';

@Component({
  selector: 'app-barra-superior',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconoComponent, SelectorDivisorComponent, SelectorEjercicioComponent, InterruptorPrivacidadComponent],
  templateUrl: './barra-superior.component.html',
  styleUrl: './barra-superior.component.scss',
})
export class BarraSuperiorComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly menuAbierto = signal(false);
  readonly esAdmin = this.auth.esAdmin;
  readonly nombre = this.auth.nombre;
  readonly iniciales = this.auth.iniciales;
  readonly enlaces = computed(() => ENLACES.filter((e) => e.barra && (!e.admin || this.esAdmin())));
  readonly conAdmin = computed(() => this.enlaces().some((e) => e.admin));

  constructor() {
    const alPulsarTecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !this.menuAbierto()) return;
      e.stopPropagation();
      this.cerrarMenu();
    };
    const alPulsarFuera = (e: PointerEvent) => {
      if (this.menuAbierto() && !this.host.nativeElement.querySelector('.ajustes')?.contains(e.target as Node)) {
        this.cerrarMenu();
      }
    };
    window.addEventListener('keydown', alPulsarTecla, true);
    document.addEventListener('pointerdown', alPulsarFuera, true);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('keydown', alPulsarTecla, true);
      document.removeEventListener('pointerdown', alPulsarFuera, true);
    });

    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.cerrarMenu());
  }

  alternarMenu(): void {
    this.menuAbierto.update((v) => !v);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  cerrarSesion(): void {
    this.cerrarMenu();
    this.router.navigate(['/login']).then((ok) => {
      if (ok) this.auth.logout();
    });
  }
}
