import { Component, OnChanges, SimpleChanges, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { HojaComponent } from '../../../core/layout/hoja/hoja.component';
import { IconoComponent } from '../../../core/layout/icono/icono.component';
import { ProgresoEstadoComponent } from '../progreso-estado/progreso-estado.component';
import { HistorialLineaComponent } from '../historial-linea/historial-linea.component';
import { EntradaHistorial } from '../../../core/services/historial.service';
import { PrivacidadService } from '../../../core/preferencias/privacidad.service';
import { Linea, Pieza } from '../../../core/models/linea.model';
import { EstadoDef, esEstadoActual, getColor, getEtiqueta, tituloEstado } from '../../../core/estados/estados';
import { diasDesde, haceDias } from '../../../core/utils/fecha.util';
import { enlaceLlamada } from '../../../core/utils/telefono.util';
import { lid } from '../../../core/utils/lid.util';

@Component({
  selector: 'app-hoja-linea',
  standalone: true,
  imports: [HojaComponent, IconoComponent, ProgresoEstadoComponent, HistorialLineaComponent, RouterLink, DatePipe, DecimalPipe],
  templateUrl: './hoja-linea.component.html',
  styleUrl: './hoja-linea.component.scss',
})
export class HojaLineaComponent implements OnChanges {
  readonly lid = lid;
  readonly linea = input.required<Linea>();
  readonly piezas = input<Pieza[]>([]);
  readonly total = input<number | null>(null);
  readonly cargandoPiezas = input(false);
  readonly etiquetaPiezas = input('Piezas');
  readonly chips = input<EstadoDef[]>([]);
  readonly verTodos = input(false);
  readonly guardando = input(false);
  readonly historial = input<EntradaHistorial[]>([]);
  readonly cargandoHistorial = input(false);

  readonly cerrar = output<void>();
  readonly cambiarEstado = output<EstadoDef>();
  readonly toggleVerTodos = output<void>();
  readonly avisar = output<void>();
  readonly ticket = output<void>();
  readonly ticketSimple = output<void>();
  readonly etiqueta = output<void>();
  readonly etiquetaEnvio = output<void>();
  readonly guardarNotas = output<string>();

  readonly textoNotas = signal('');
  readonly notasCambiadas = computed(() => this.textoNotas() !== (this.linea().notas ?? ''));
  readonly telLlamada = computed(() => enlaceLlamada(this.linea().cliente_telefono));
  readonly estadoAbierto = signal(false);
  readonly historialAbierto = signal(false);
  readonly resumenHistorial = computed(() => {
    const hs = this.historial();
    return hs.length ? { total: hs.length, ultimo: hs[hs.length - 1] } : null;
  });

  esEstadoActual = esEstadoActual;
  getColor = getColor;
  getEtiqueta = getEtiqueta;
  tituloEstado = tituloEstado;
  diasDesde = diasDesde;
  haceDias = haceDias;
  nombreCorto = inject(PrivacidadService).nombre;

  ngOnChanges(cambios: SimpleChanges): void {
    const c = cambios['linea'];
    if (c && c.previousValue?.id !== c.currentValue?.id) {
      this.textoNotas.set(this.linea().notas ?? '');
      this.estadoAbierto.set(false);
      this.historialAbierto.set(false);
    }
  }
}
