import { Component, DestroyRef, DoCheck, OnInit, ViewChild, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { LineaService, LineaPayload } from '../../core/services/linea.service';
import { ESTADOS_ENTRADA, EstadoDef } from '../../core/estados/estados';
import { ClienteService } from '../../core/services/cliente.service';
import { ProveedorService, Proveedor } from '../../core/services/proveedor.service';
import { ClienteSelectorComponent } from '../cliente-selector/cliente-selector.component';
import { ClienteResumenComponent } from '../cliente-resumen/cliente-resumen.component';
import { ModeloInputComponent } from '../modelo-input/modelo-input.component';
import { Linea, Flujo, Fase, TipoCobro, Pieza } from '../../core/models/linea.model';
import { Cliente } from '../../core/models/cliente.model';
import { normalizar } from '../../core/utils/texto.util';
import { ConCambiosPendientes } from '../../core/guards/sin-cambios.guard';
import { ConfirmacionService } from '../../core/layout/confirmacion/confirmacion.service';
import { PantallaService } from '../../core/layout/pantalla.service';

@Component({
  selector: 'app-linea-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ClienteSelectorComponent, ClienteResumenComponent, ModeloInputComponent],
  templateUrl: './linea-form.component.html',
  styleUrl: './linea-form.component.scss',
})
export class LineaFormComponent implements OnInit, DoCheck, ConCambiosPendientes {
  private readonly route     = inject(ActivatedRoute);
  private readonly router    = inject(Router);
  private readonly lineaSvc  = inject(LineaService);
  private readonly proveedorSvc = inject(ProveedorService);
  private readonly confirmacion = inject(ConfirmacionService);
  readonly pantalla = inject(PantallaService);

  @ViewChild(ClienteSelectorComponent) selectorCliente?: ClienteSelectorComponent;

  private fotoInicial: string | null = null;
  private guardado = false;
  private avisoSalidaActivo = false;
  private readonly alSalirPagina = (e: BeforeUnloadEvent) => {
    e.preventDefault();
    e.returnValue = '';
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => this.activarAvisoSalida(false));
  }

  // Modo
  readonly modoEdicion = signal(false);
  lineaId: number | null = null;

  // Estado UI
  readonly cargando   = signal(false);
  readonly guardando  = signal(false);
  readonly error      = signal<string | null>(null);

  // Opciones
  readonly proveedores = signal<Proveedor[]>([]);

  // Busqueda de cliente
  // Cliente
  readonly clienteSelec = signal<Cliente | null>(null);

  // --- CAMPOS DEL FORMULARIO ---
  flujo: Flujo = 'reparacion';
  fase: Fase   = 'por_reparar';
  avisado      = false;
  movil_en_tienda = false;
  modelo       = '';
  problema_o_pieza = '';
  piezas: Pieza[] = [{ descripcion: '', importe: null }];
  notas        = '';
  importe: number | null = null;
  tipo_cobro: TipoCobro = 'normal';
  fecha_entrada  = this.hoy();
  fecha_pedido   = '';
  fecha_recogida_prevista = '';
  proveedor_id: number | null = null;
  taller: 'Phonestorm' | 'Infotec' | '' = '';
  fecha_envio_taller   = '';
  fecha_retorno_taller = '';

  readonly estadosEntrada = ESTADOS_ENTRADA;
  readonly estadoEntradaId = signal(ESTADOS_ENTRADA[0]?.id ?? 'reparar');
  subtipo: 'venta' | 'compra' | null = null;

  readonly defActivo = computed(
    () => this.estadosEntrada.find((e) => e.id === this.estadoEntradaId()) ?? null,
  );

  readonly tinte = computed(() => this.diluir(this.defActivo()?.color ?? '#FFFFFF'));
  
  esClaro(color: string): boolean {
    const { r, g, b } = this.aRgb(color);
    const croma = Math.max(r, g, b) - Math.min(r, g, b);
    return croma < 20;
  }

  seleccionarEstado(def: EstadoDef): void {
    this.estadoEntradaId.set(def.id);
    this.aplicarEstadoEntrada();
  }

  private aRgb(hex: string): { r: number; g: number; b: number } {
    const h = hex.replace('#', '');
    return {
      r: parseInt(h.substring(0, 2), 16),
      g: parseInt(h.substring(2, 4), 16),
      b: parseInt(h.substring(4, 6), 16),
    };
  }

  private diluir(hex: string): string {
    const FUERZA = 0.80;
    const { r, g, b } = this.aRgb(hex);
    const mezcla = (c: number) => Math.round(c + (255 - c) * (1 - FUERZA));
    return `rgb(${mezcla(r)}, ${mezcla(g)}, ${mezcla(b)})`;
  }

  // Opciones de selects
  readonly flujos: { val: Flujo; label: string }[] = [
    { val: 'reparacion', label: 'Reparación' },
    { val: 'pieza',      label: 'Pieza' },
    { val: 'accesorio',  label: 'Accesorio' },
    { val: 'venta',      label: 'Venta' },
  ];

  readonly fasesPorFlujo: Record<Flujo, { val: Fase; label: string }[]> = {
    reparacion: [
      { val: 'por_reparar',       label: 'Reparando' },
      { val: 'por_enviar_taller', label: 'Enviar a taller' },
      { val: 'en_taller',         label: 'En taller' },
      { val: 'reparado',          label: 'Reparado - Avisado' },
      { val: 'entregado',         label: 'Finalizado' },
      { val: 'no_reparable',      label: 'No se puede reparar' },
      { val: 'cancelado',         label: 'Cancelado' },
    ],
    pieza: [
      { val: 'por_pedir', label: 'Pedir pieza' },
      { val: 'pedido',    label: 'Pieza pedida' },
      { val: 'en_tienda', label: 'Pieza en tienda - Avisado' },
      { val: 'entregado', label: 'Finalizado' },
      { val: 'cancelado', label: 'Cancelado' },
    ],
    accesorio: [
      { val: 'por_pedir', label: 'Pedir accesorio' },
      { val: 'pedido',    label: 'Accesorio pedido' },
      { val: 'en_tienda', label: 'Accesorio en tienda - Avisado' },
      { val: 'entregado', label: 'Finalizado' },
      { val: 'cancelado', label: 'Cancelado' },
    ],
    venta: [
      { val: 'entregado', label: 'Vendido' },
      { val: 'cancelado', label: 'Cancelado' },
    ],
  };

  get fases() { return this.fasesPorFlujo[this.flujo]; }
  get esPieza()      { return this.flujo === 'pieza' || this.flujo === 'accesorio'; }
  get esReparacion() { return this.flujo === 'reparacion'; }

  get muestraRecogida(): boolean {
    return this.flujo === 'reparacion' || (this.flujo === 'pieza' && this.movil_en_tienda);
  }

  get etiquetaPiezas(): string {
    if (this.flujo === 'pieza')     return 'Piezas';
    if (this.flujo === 'accesorio') return 'Accesorios';
    if (this.flujo === 'venta')     return 'Artículos';
    return 'Problema';
  }

  get totalPiezas(): number | null {
    let hay = false;
    let suma = 0;
    for (const p of this.piezas) {
      const n = this.aImporte(p.importe);
      if (n !== null) {
        hay = true;
        suma += n;
      }
    }
    return hay ? Math.round(suma * 100) / 100 : null;
  }

  anadirPieza(): void {
    this.piezas.push({ descripcion: '', importe: null });
    this.focoEnPieza(this.piezas.length - 1);
  }

  quitarPieza(i: number): void {
    if (this.piezas.length === 1) {
      this.piezas[0] = { descripcion: '', importe: null };
      return;
    }
    this.piezas.splice(i, 1);
  }

  onEnterPieza(ev: Event, i: number): void {
    ev.preventDefault();
    if (i < this.piezas.length - 1) {
      this.focoEnPieza(i + 1);
      return;
    }
    if (!(this.piezas[i].descripcion ?? '').trim()) return;
    this.anadirPieza();
  }

  subirCampo(ev: FocusEvent): void {
    if (!this.pantalla.esMovil()) return;
    const campo = ev.currentTarget as HTMLElement;
    setTimeout(() => campo.scrollIntoView({ block: 'start' }), 300);
  }

  private aImporte(valor: unknown): number | null {
    if (valor === null || valor === undefined) return null;
    const texto = String(valor).trim().replace(',', '.');
    if (texto === '') return null;
    const n = Number(texto);
    return Number.isNaN(n) ? null : n;
  }

  private focoEnPieza(i: number): void {
    setTimeout(() => {
      document.querySelector<HTMLInputElement>(`[data-pieza-alta="${i}"]`)?.focus();
    });
  }

  private piezasLimpias(): Pieza[] {
    return this.piezas
      .map((p, i) => ({
        descripcion: (p.descripcion ?? '').trim(),
        importe: this.aImporte(p.importe),
        orden: i,
      }))
      .filter((p) => p.descripcion !== '');
  }

  ngOnInit(): void {
    this.cargarProveedores();
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.modoEdicion.set(true);
      this.lineaId = Number(id);
      this.cargarLinea(this.lineaId);
    } else {
      this.aplicarEstadoEntrada();
      this.fotoInicial = this.foto();
    }
  }

  ngDoCheck(): void {
    this.activarAvisoSalida(this.hayCambios());
  }

  puedeSalir(): boolean | Promise<boolean> {
    if (!this.hayCambios()) return true;
    return this.confirmacion.pedir({
      titulo: '¿Descartar la línea sin guardar?',
      mensaje: 'Se perderá lo que has rellenado.',
      aceptar: 'Descartar',
      cancelar: 'Seguir editando',
      peligro: true,
    });
  }

  private hayCambios(): boolean {
    return !this.modoEdicion() && !this.guardado && this.fotoInicial !== null && this.foto() !== this.fotoInicial;
  }

  private foto(): string {
    return JSON.stringify({
      estado: this.estadoEntradaId(),
      modelo: this.modelo,
      piezas: this.piezas.map((p) => [p.descripcion ?? '', p.importe ?? null]),
      cliente: this.clienteSelec()?.id ?? null,
      recogida: this.fecha_recogida_prevista,
      notas: this.notas,
    });
  }

  private activarAvisoSalida(activo: boolean): void {
    if (activo === this.avisoSalidaActivo) return;
    this.avisoSalidaActivo = activo;
    if (activo) window.addEventListener('beforeunload', this.alSalirPagina);
    else window.removeEventListener('beforeunload', this.alSalirPagina);
  }

  private hoy(): string {
    return new Date().toISOString().split('T')[0];
  }

  private cargarProveedores(): void {
    this.proveedorSvc.list().subscribe({
      next: (p) => this.proveedores.set(p),
      error: () => {},
    });
  }

  private cargarLinea(id: number): void {
    this.cargando.set(true);
    this.lineaSvc.getById(id).subscribe({
      next: (l) => {
        this.flujo     = l.flujo;
        this.fase      = l.fase;
        this.avisado   = !!l.avisado;
        this.movil_en_tienda = !!l.movil_en_tienda;
        this.modelo    = l.modelo ?? '';
        this.problema_o_pieza = l.problema_o_pieza ?? '';
        this.notas     = l.notas ?? '';
        this.importe   = l.importe;
        this.tipo_cobro = l.tipo_cobro;
        this.fecha_entrada = l.fecha_entrada ?? this.hoy();
        this.fecha_pedido  = l.fecha_pedido ?? '';
        this.fecha_recogida_prevista = l.fecha_recogida_prevista ?? '';
        this.proveedor_id  = l.proveedor_id;
        this.taller    = (l.taller as 'Phonestorm' | 'Infotec') ?? '';
        this.fecha_envio_taller   = l.fecha_envio_taller ?? '';
        this.fecha_retorno_taller = l.fecha_retorno_taller ?? '';

        if (l.cliente_nombre) {
          this.clienteSelec.set({
            id: l.cliente_id!,
            nombre: l.cliente_nombre,
            telefono: l.cliente_telefono,
          });
        }
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudo cargar la línea');
        this.cargando.set(false);
      },
    });
  }

  onClienteChange(c: Cliente | null): void {
    this.clienteSelec.set(c);
  }

  onFlujoChange(): void {
    // Resetear fase al primer valor valido del nuevo flujo
    this.fase = this.fases[0].val;
  }

  aplicarEstadoEntrada(): void {
    const def = this.defActivo();
    if (!def) return;
    this.flujo = def.flujo;
    this.fase = def.fase;
    this.avisado = def.avisado;
    this.movil_en_tienda = def.movil_en_tienda;
    this.subtipo = def.subtipo ?? null;
    this.taller = def.taller ?? '';
    this.proveedor_id = def.proveedor ? this.proveedorIdPorNombre(def.proveedor) : null;
  }

  private proveedorIdPorNombre(nombre: string): number | null {
    const p = this.proveedores().find((x) => normalizar(x.nombre) === normalizar(nombre));
    return p ? p.id : null;
  }

  onSubmit(): void {
    if (this.guardando()) return;
    if (!this.clienteSelec()) {
      this.selectorCliente?.pedirCliente();
      return;
    }

    const payload: LineaPayload = {
      tienda_id: 1,
      flujo:     this.flujo,
      fase:      this.fase,
      avisado:   this.avisado as any,
      movil_en_tienda: this.movil_en_tienda as any,
      modelo:    this.modelo || null,
      notas:     this.notas || null,
      tipo_cobro: this.tipo_cobro,
      fecha_entrada: this.fecha_entrada || null,
      fecha_pedido:  this.fecha_pedido || null,
      fecha_recogida_prevista: this.fecha_recogida_prevista || null,
      proveedor_id: this.proveedor_id,
      taller: this.taller || null,
      fecha_envio_taller:   this.fecha_envio_taller || null,
      fecha_retorno_taller: this.fecha_retorno_taller || null,
      subtipo: this.subtipo,
      cliente_id: this.clienteSelec()?.id ?? null,
    };

    if (this.modoEdicion()) {
      payload.problema_o_pieza = this.problema_o_pieza || null;
      payload.importe = this.importe;
    } else {
      payload.piezas = this.piezasLimpias();
    }

    this.guardando.set(true);
    this.error.set(null);

    const op$ = this.modoEdicion()
      ? this.lineaSvc.update(this.lineaId!, payload)
      : this.lineaSvc.create(payload);

    op$.subscribe({
      next: () => {
        this.guardando.set(false);
        this.guardado = true;
        this.activarAvisoSalida(false);
        this.router.navigate(['/tablero']);
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.error?.message ?? 'Error al guardar');
      },
    });
  }

  volver(): void {
    this.router.navigate(['/tablero']);
  }
}
