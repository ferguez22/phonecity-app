import {Component, OnInit, ViewChild, ElementRef, inject, signal, computed, effect, HostListener} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { IconoComponent } from '../../core/layout/icono/icono.component';
import { PantallaService } from '../../core/layout/pantalla.service';
import { PreferenciasService } from '../../core/preferencias/preferencias.service';
import { LineaService, LineaFiltros, LineaPayload } from '../../core/services/linea.service';
import { HistorialService, EntradaHistorial } from '../../core/services/historial.service';
import { ClienteSelectorComponent } from '../cliente-selector/cliente-selector.component';
import { ProveedorService, Proveedor } from '../../core/services/proveedor.service';
import { Linea, Pieza } from '../../core/models/linea.model';
import { PedidoModalComponent } from '../pedido-modal/pedido-modal.component';
import { ConsultaTallerModalComponent } from '../consulta-taller-modal/consulta-taller-modal.component';
import { AvisarModalComponent, ModoAvisar } from '../avisar-modal/avisar-modal.component';
import { ModeloInputComponent } from '../modelo-input/modelo-input.component';
import { TarjetasLineasComponent, GrupoDia } from './tarjetas-lineas/tarjetas-lineas.component';
import { HojaLineaComponent } from './hoja-linea/hoja-linea.component';
import { ProgresoEstadoComponent } from './progreso-estado/progreso-estado.component';
import { HistorialLineaComponent } from './historial-linea/historial-linea.component';
import { TicketService } from '../../core/tickets/ticket.service';
import { EtiquetaService } from '../../core/etiquetas/etiqueta.service';
import { Cliente } from '../../core/models/cliente.model';
import { normalizar, soloDigitos, casaTodos, separarBusqueda, casaFrases, iniciales } from '../../core/utils/texto.util';
import { limpiarTelefono, enlaceLlamada } from '../../core/utils/telefono.util';
import { diasDesde, haceDias } from '../../core/utils/fecha.util';
import { lid, lidConAnio } from '../../core/utils/lid.util';
import { PrivacidadService } from '../../core/preferencias/privacidad.service';
import { ESTADO_OPTIONS, EstadoDef, colorEstado, esEstadoActual, getColor, getEtiqueta, tituloEstado, estadoActualDef, siguientesDe, esTerminal, mensajeWhatsapp, tieneMensajeEspecifico} from '../../core/estados/estados';

interface Boton { label: string; color?: string; texto?: string; filtros: LineaFiltros; filtroClient?: (l: Linea) => boolean; aplicaHistorial?: boolean; fasesHistorial?: string[];}

const slugFiltro = (label: string) => normalizar(label).replace(/[^a-z0-9]+/g, '-');

type FilaTablero =
  | { tipo: 'divisor'; fecha: string; key: string }
  | { tipo: 'ejercicio'; ejercicio: number; key: string }
  | { tipo: 'linea'; linea: Linea };

@Component({
  selector: 'app-tablero',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IconoComponent, PedidoModalComponent, ConsultaTallerModalComponent, AvisarModalComponent, ClienteSelectorComponent, ModeloInputComponent, TarjetasLineasComponent, HojaLineaComponent, ProgresoEstadoComponent, HistorialLineaComponent],
  templateUrl: './tablero.component.html',
  styleUrl: './tablero.component.scss',
  animations: [
    trigger('expand', [
      transition(':enter', [
        style({ height: '0', opacity: 0 }),
        animate('220ms cubic-bezier(0.16, 1, 0.3, 1)', style({ height: '*', opacity: 1 })),
      ]),
      transition(':leave', [
        animate('160ms ease', style({ height: '0', opacity: 0 })),
      ]),
    ]),
  ],
})
  
export class TableroComponent implements OnInit {
  @ViewChild('tablaArea', { static: true }) tablaArea!: ElementRef<HTMLElement>;
  @ViewChild('busquedaInput') busquedaInput!: ElementRef<HTMLInputElement>;
  
  edModelo = '';
  edPiezas: Pieza[] = [{ descripcion: '', importe: null }];
  piezasLinea: Pieza[] = [];
  edRecogida = '';
  edTelAlt = '';
  edNotas = '';
  private datosOriginales: LineaPayload | null = null;

  readonly pantalla = inject(PantallaService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private abrirPendiente: number | null = null;
  private readonly lineas$ = inject(LineaService);
  private readonly histSvc = inject(HistorialService);
  private readonly proveedorSvc = inject(ProveedorService);
  private readonly ticketSvc = inject(TicketService);
  private readonly etiquetaSvc = inject(EtiquetaService);  private filtrosActivos: LineaFiltros = {};
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly busqueda$ = new Subject<string>();
  private readonly cacheIndice = new WeakMap<Linea, string>();
  private indiceDe(l: Linea): string {
    const cacheado = this.cacheIndice.get(l);
    if (cacheado !== undefined) return cacheado;
    const texto = normalizar([
      lidConAnio(l),
      lid(l),
      l.modelo,
      l.cliente_nombre,
      l.cliente_telefono,
      l.problema_o_pieza,
      l.notas,
      l.importe,
      getEtiqueta(l),
    ].filter((v) => v !== null && v !== undefined && v !== '').join(' | '));
    const digitos = soloDigitos(`${l.numero} ${l.cliente_telefono ?? ''} ${l.importe ?? ''} ${l.modelo ?? ''} ${l.notas ?? ''}`,);
    const completo = `${texto} ${digitos}`;
    this.cacheIndice.set(l, completo);
    return completo;
  }

  readonly lineas = signal<Linea[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly errorPanel = signal<string | null>(null);
  @ViewChild(ClienteSelectorComponent) selectorCliente?: ClienteSelectorComponent;
  private errorTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const msg = this.error();
      if (this.errorTimer) clearTimeout(this.errorTimer);
      this.errorTimer = msg ? setTimeout(() => this.error.set(null), 4000) : null;
    });
  }
  readonly busqueda = signal('');
  readonly busquedaAplicada = signal('');
  readonly proveedores = signal<Proveedor[]>([]);
  readonly estadoOptions = ESTADO_OPTIONS;
  readonly guardando = signal(false);
  readonly expandedId = signal<number | null>(null);
  readonly verTodos = signal(false);
  readonly estadoAbierto = signal(false);
  readonly editandoCliente = signal(false);
  readonly estadoActivo = signal<EstadoDef | null>(null);
  readonly filtrosExpandidos = signal(false);
  readonly incluirHistorial = signal(false);
  readonly pedidoAbierto = signal(false);
  readonly tallerAbierto = signal(false);
  readonly avisarAbierto = signal(false);
  readonly modoAvisar = signal<ModoAvisar>('todos');
  readonly toastWa = signal<Linea | null>(null);
  readonly lid = lid;
  private readonly preferencias = inject(PreferenciasService);
  readonly divisorModo = this.preferencias.divisorModo;
  readonly soloEsteAnio = computed(() => this.preferencias.ejercicioModo() === 'actual');
  readonly panelHistorial = signal<EntradaHistorial[]>([]);
  readonly panelCargando = signal(false);
  readonly edPiezasCargando = signal(false);
  readonly filasVacias = [0, 1, 2, 3, 4];

  readonly clienteSelec = signal<Cliente | null>(null);
  readonly botonActivo = signal('Todo');

  readonly botones: Boton[] = [
    { label: 'Todo', color: '#212529', texto: '#ffffff', filtros: {} },
    { label: 'Móviles en tienda', color: colorEstado('reparado_avisado'), filtros: { vista: 'moviles_en_tienda' } },
    {
      label: 'Reparar + Avisado',
      color: colorEstado('reparar'),
      filtros: { flujo: 'reparacion' },
      filtroClient: (l) => l.fase === 'por_reparar' || (l.fase === 'reparado' && !!l.avisado),
    },
    {
      label: 'Piezas',
      color: colorEstado('pieza_pedida_movil'),
      filtros: { flujo: 'pieza' },
      filtroClient: (l) => !!l.es_historico || (l.fase !== 'entregado' && l.fase !== 'cancelado'),
      aplicaHistorial: true,
    },
    {
      label: 'Accesorios',
      color: colorEstado('acc_en_tienda_wephone'),
      filtros: { flujo: 'accesorio' },
      filtroClient: (l) => !!l.es_historico || (l.fase !== 'entregado' && l.fase !== 'cancelado'),
      aplicaHistorial: true,
    },
    { label: 'No reparable', color: colorEstado('no_reparable_entregado'), filtros: { flujo: 'reparacion', fase: 'no_reparable' }, aplicaHistorial: true, fasesHistorial: ['no_reparable'] },
    {
      label: 'Taller',
      color: colorEstado('enviado_taller_phonestorm'),
      filtros: { flujo: 'reparacion' },
      filtroClient: (l) => !!l.es_historico || l.fase === 'por_enviar_taller' || l.fase === 'en_taller',
      aplicaHistorial: true,
      fasesHistorial: ['por_enviar_taller', 'en_taller'],
    },
    { label: 'Venta/Compra', color: colorEstado('compra'), filtros: { flujo: 'venta' } },
  ];

  readonly mostrarToggleHistorial = computed(() => {
    const bt = this.botones.find((b) => b.label === this.botonActivo());
    return !!bt?.aplicaHistorial;
  });

  readonly mostrarBotonTaller = computed(() => {
    if (this.botonActivo() === 'Taller') return true;
    const est = this.estadoActivo();
    return est?.fase === 'por_enviar_taller' || est?.fase === 'en_taller';
  });
  
  readonly mostrarBotonAvisar = computed(() => {
    const bt = this.botonActivo();
    if (bt === 'Móviles en tienda' || bt === 'Reparar + Avisado' || bt === 'No reparable') return true;
    const est = this.estadoActivo();
    return est?.id === 'reparado_avisado' || est?.id === 'no_reparable_avisado';
  });

  readonly lineasVisibles = computed(() => {
    if (!this.soloEsteAnio()) return this.lineas();
    const actual = new Date().getFullYear();
    return this.lineas().filter((l) => l.ejercicio === actual);
  });

  readonly abiertasOcultas = computed(() => {
    if (!this.soloEsteAnio()) return 0;
    const actual = new Date().getFullYear();
    return this.lineas().filter((l) => l.ejercicio !== actual && !esTerminal(l)).length;
  });

  verTodosLosAnios(): void {
    this.preferencias.setEjercicioModo('todos');
  }

  readonly lineasFiltradas = computed(() => {
    const { terminos, frases } = separarBusqueda(this.busquedaAplicada());
    if (terminos.length === 0 && frases.length === 0) return this.lineasVisibles();
    return this.lineasVisibles().filter((l) => {
      const indice = this.indiceDe(l);
      return casaTodos(indice, terminos) && casaFrases(indice, frases);
    });
  });
  
  readonly total = computed(() => this.lineasFiltradas().length);

  readonly mostrarDivisor = computed(() => {
    const modo = this.divisorModo();
    if (modo === 'off') return false;
    if (modo === 'todos') return true;
    return this.botonActivo() === 'Todo';
  });

  readonly filas = computed<FilaTablero[]>(() => {
    const ls = this.lineasFiltradas();
    const conDivisor = this.mostrarDivisor();
    const out: FilaTablero[] = [];
    let ultimaFecha: string | null = null;
    let ultimoEjercicio: number | null = null;
    for (const l of ls) {
      if (ultimoEjercicio !== null && l.ejercicio !== ultimoEjercicio) {
        out.push({ tipo: 'ejercicio', ejercicio: l.ejercicio, key: `ejercicio-${l.ejercicio}-${l.id}` });
        ultimaFecha = null;
      }
      ultimoEjercicio = l.ejercicio;
      const f = l.fecha_entrada;
      if (conDivisor && f && f !== ultimaFecha) {
        out.push({ tipo: 'divisor', fecha: f, key: `div-${f}-${l.id}` });
        ultimaFecha = f;
      }
      out.push({ tipo: 'linea', linea: l });
    }
    return out;
  });

  readonly gruposMovil = computed<GrupoDia[]>(() => {
    const ls = this.lineasFiltradas();
    const porDia = this.mostrarDivisor();
    const grupos: GrupoDia[] = [];
    let ultimoEjercicio: number | null = null;
    for (const l of ls) {
      const f = porDia ? l.fecha_entrada ?? '' : '';
      const clave = `${l.ejercicio}-${f}`;
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.clave === clave) {
        ultimo.lineas.push(l);
        continue;
      }
      const cambiaEjercicio = ultimoEjercicio !== null && l.ejercicio !== ultimoEjercicio;
      grupos.push({
        clave,
        titulo: f ? this.formatoDivisor(f) : null,
        ejercicio: cambiaEjercicio ? l.ejercicio : null,
        lineas: [l],
      });
      ultimoEjercicio = l.ejercicio;
    }
    return grupos;
  });

  readonly lineaAbierta = computed(() => {
    const id = this.expandedId();
    return id === null ? null : this.lineas().find((l) => l.id === id) ?? null;
  });

  getColor = getColor;
  getEtiqueta = getEtiqueta;
  tituloEstado = tituloEstado;
  private readonly privacidad = inject(PrivacidadService);
  nombreCorto = this.privacidad.nombre;
  telefonoCorto = this.privacidad.telefono;

  onBuscar(q: string): void {
    this.busqueda.set(q);
    this.busqueda$.next(q);
  }

  limpiarBusqueda(): void {
    this.busqueda.set('');
    this.busquedaAplicada.set('');
    this.busqueda$.next('');
  }

  ngOnInit(): void {
    const abrir = Number(this.route.snapshot.queryParamMap.get('abrir'));
    if (abrir) this.abrirPendiente = abrir;
    const filtro = this.route.snapshot.queryParamMap.get('filtro');
    const boton = filtro ? this.botones.find((b) => slugFiltro(b.label) === filtro) : undefined;
    if (boton) {
      this.filtrosActivos = boton.filtros;
      this.botonActivo.set(boton.label);
      this.router.navigate([], { relativeTo: this.route, queryParams: { filtro: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
    this.cargar();
    this.proveedorSvc.list().subscribe({ next: (p) => this.proveedores.set(p), error: () => {} });
    this.busqueda$
      .pipe(debounceTime(150), distinctUntilChanged())
      .subscribe((q) => this.busquedaAplicada.set(q));
  }

  seleccionarBoton(boton: Boton): void {
    this.filtrosActivos = boton.filtros;
    this.botonActivo.set(boton.label);
    this.estadoActivo.set(null);
    this.limpiarBusqueda();
    this.expandedId.set(null);
    this.cargar();
  }

  seleccionarEstado(est: EstadoDef): void {
    this.filtrosActivos = {};
    this.botonActivo.set('');
    this.estadoActivo.set(est);
    this.limpiarBusqueda();
    this.expandedId.set(null);
    this.cargar();
  }

  resetEstado(): void {
    this.seleccionarBoton(this.botones[0]);
  }

  toggleFiltrosExpandidos(): void {
    this.filtrosExpandidos.update((v) => !v);
  }

  toggleIncluirHistorial(): void {
    this.incluirHistorial.update((v) => !v);
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.expandedId.set(null);
    const filtros: LineaFiltros = { ...this.filtrosActivos };
    const bt = this.botones.find((b) => b.label === this.botonActivo());
    if (this.incluirHistorial() && bt?.aplicaHistorial) {
      filtros.incluir_historial = true;
      if (bt.fasesHistorial?.length) filtros.fases_historial = bt.fasesHistorial.join(',');
    }
    this.lineas$.list(filtros).subscribe({
      next: (data) => {
        let filtradas = data;
        if (bt?.filtroClient) filtradas = filtradas.filter(bt.filtroClient);
        const est = this.estadoActivo();
        if (est) filtradas = filtradas.filter((l) => esEstadoActual(est, l));
        this.lineas.set(filtradas);
        this.cargando.set(false);
        setTimeout(() => {
          const area = this.tablaArea.nativeElement;
          if (this.abrirPendiente !== null && this.abrirLineaPendiente(area)) return;
          area.scrollTo({ top: area.scrollHeight, behavior: 'instant' });
        }, 80);
      },
      error: () => { this.error.set('Error al cargar'); this.cargando.set(false); },
    });
  }

  private abrirLineaPendiente(area: HTMLElement): boolean {
    const id = this.abrirPendiente;
    this.abrirPendiente = null;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { abrir: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
    const linea = this.lineas().find((l) => l.id === id);
    const tarjeta = area.querySelector<HTMLElement>(`[data-linea="${id}"]`);
    if (!linea || !tarjeta) return false;
    tarjeta.scrollIntoView({ block: 'center', behavior: 'instant' });
    this.toggleExpand(linea);
    return true;
  }

  toggleExpand(linea: Linea): void {
    if (this.expandedId() === linea.id) {
      this.expandedId.set(null);
      return;
    }
    this.expandedId.set(linea.id);
    this.verTodos.set(false);
    this.estadoAbierto.set(false);
    this.editandoCliente.set(false);
    this.errorPanel.set(null);


    this.edModelo = linea.modelo ?? '';
    this.edRecogida = linea.fecha_recogida_prevista ?? '';
    this.edNotas = linea.notas ?? '';

      if (linea.cliente_nombre) {
      this.clienteSelec.set({ id: linea.cliente_id!, nombre: linea.cliente_nombre, telefono: linea.cliente_telefono });
    } else {
      this.clienteSelec.set(null);
    }
    this.datosOriginales = null;
    const originales = this.datosPanel();

    this.edPiezas = [{ descripcion: linea.problema_o_pieza ?? '', importe: linea.importe }];
    this.piezasLinea = [];
    this.edPiezasCargando.set(true);
    this.lineas$.getById(linea.id).subscribe({
      next: (l) => {
        if (this.expandedId() !== linea.id) return;
        const ps = l.piezas ?? [];
        this.piezasLinea = ps;
        this.edPiezas = ps.length
          ? ps.map((p) => ({
              descripcion: p.descripcion,
              importe: p.importe === null || p.importe === undefined ? null : Number(p.importe),
            }))
          : [{ descripcion: l.problema_o_pieza ?? '', importe: l.importe }];
        this.datosOriginales = { ...originales, piezas: this.edPiezasLimpias() };
        this.edPiezasCargando.set(false);
      },
      error: () => this.edPiezasCargando.set(false),
    });

    this.panelHistorial.set([]);
    this.panelCargando.set(true);
    this.histSvc.get(linea.id).subscribe({
      next: (h) => { this.panelHistorial.set(h); this.panelCargando.set(false); },
      error: () => this.panelCargando.set(false),
    });
  }

  cerrarDetalle(): void {
    const id = this.expandedId();
    if (id === null) return;
    this.expandedId.set(null);
    if (this.pantalla.esMovil()) return;
    setTimeout(() => {
      this.tablaArea.nativeElement.querySelector<HTMLElement>(`[data-fila-linea="${id}"]`)?.focus();
    });
  }

  cambiarEstado(opt: EstadoDef, linea: Linea): void {
    if (this.guardando() || this.esEstadoActual(opt, linea)) return;

    const payload: LineaPayload = {
      fase: opt.fase,
      avisado: (opt.avisado ? 1 : 0) as unknown as number,
      movil_en_tienda: (opt.movil_en_tienda ? 1 : 0) as unknown as number,
    };
    if (!opt.preservaFlujo) {
      payload.flujo = opt.flujo;
      payload.subtipo = opt.subtipo ?? null;
      payload.taller = opt.taller ?? null;
      payload.proveedor_id = opt.flujo === 'accesorio' ? this.proveedorIdPorNombre(opt.proveedor) : null;
    }

    this.guardando.set(true);
    this.lineas$.update(linea.id, payload).subscribe({
      next: (updated) => {
        const merged = { ...linea, ...updated } as Linea;
        this.lineas.update((c) => c.map((x) => x.id === linea.id ? merged : x));
        this.guardando.set(false);
        if (tieneMensajeEspecifico(merged) && merged.cliente_telefono) {
          this.mostrarToastWa(merged);
        }
      },
      error: (err) => { this.guardando.set(false); this.error.set(err?.error?.error?.message ?? 'Error'); },
    });
  }

  etiquetaPiezasDe(linea: Linea): string {
    if (linea.flujo === 'pieza')     return 'Piezas';
    if (linea.flujo === 'accesorio') return 'Accesorios';
    if (linea.flujo === 'venta')     return 'Artículos';
    return 'Problema';
  }

  get totalEdPiezas(): number | null {
    let hay = false;
    let suma = 0;
    for (const p of this.edPiezas) {
      const n = Number(p.importe);
      if (p.importe !== null && p.importe !== undefined && String(p.importe) !== '' && !Number.isNaN(n)) {
        hay = true;
        suma += n;
      }
    }
    return hay ? Math.round(suma * 100) / 100 : null;
  }

  anadirEdPieza(): void {
    this.edPiezas.push({ descripcion: '', importe: null });
    this.focoEnEdPieza(this.edPiezas.length - 1);
  }

  quitarEdPieza(i: number): void {
    if (this.edPiezas.length === 1) {
      this.edPiezas[0] = { descripcion: '', importe: null };
      return;
    }
    this.edPiezas.splice(i, 1);
  }

  onEnterEdPieza(ev: Event, i: number): void {
    ev.preventDefault();
    if (i < this.edPiezas.length - 1) {
      this.focoEnEdPieza(i + 1);
      return;
    }
    if (!(this.edPiezas[i].descripcion ?? '').trim()) return;
    this.anadirEdPieza();
  }

  private focoEnEdPieza(i: number): void {
    setTimeout(() => {
      document.querySelector<HTMLInputElement>(`[data-pieza-panel="${i}"]`)?.focus();
    });
  }

  private edPiezasLimpias(): Pieza[] {
    return this.edPiezas
      .map((p, i) => ({
        descripcion: (p.descripcion ?? '').trim(),
        importe: p.importe === null || p.importe === undefined || String(p.importe) === ''
          ? null
          : Number(p.importe),
        orden: i,
      }))
      .filter((p) => p.descripcion !== '');
  }

  private datosPanel(): LineaPayload {
    return {
      modelo: this.edModelo || null,
      piezas: this.edPiezasLimpias(),
      fecha_recogida_prevista: this.edRecogida || null,
      notas: this.edNotas || null,
      cliente_id: this.clienteSelec()?.id ?? null,
    };
  }

  private cambiosPanel(): LineaPayload {
    const originales = this.datosOriginales;
    if (!originales) return {};
    const actuales = this.datosPanel();
    const cambios: Record<string, unknown> = {};
    for (const [clave, valor] of Object.entries(actuales)) {
      if (JSON.stringify(valor) !== JSON.stringify(originales[clave as keyof LineaPayload])) cambios[clave] = valor;
    }
    return cambios as LineaPayload;
  }

  hayCambiosPanel(): boolean {
    return Object.keys(this.cambiosPanel()).length > 0;
  }

  guardarDatos(linea: Linea): void {
    if (this.guardando() || this.edPiezasCargando()) return;
    const payload = this.cambiosPanel();
    if (Object.keys(payload).length === 0) return;
    if (!this.clienteSelec() || this.editandoCliente()) {
      this.selectorCliente?.pedirCliente();
      return;
    }
    const enviados = this.datosPanel();
    this.guardando.set(true);
    this.errorPanel.set(null);
    this.lineas$.update(linea.id, payload).subscribe({
      next: (updated) => {
        this.lineas.update((c) => c.map((x) => x.id === linea.id ? { ...x, ...updated } : x));
        if (this.expandedId() === linea.id) this.datosOriginales = enviados;
        this.guardando.set(false);
      },
      error: (err) => {
        this.guardando.set(false);
        const msg = err?.error?.error?.message ?? 'Error';
        if (err?.status === 400) this.errorPanel.set(msg);
        else this.error.set(msg);
      },
    });
  }

  guardarNotas(linea: Linea, notas: string): void {
    if (this.guardando() || (notas || null) === (linea.notas || null)) return;
    this.guardando.set(true);
    this.lineas$.update(linea.id, { notas: notas || null }).subscribe({
      next: (updated) => {
        this.lineas.update((c) => c.map((x) => x.id === linea.id ? { ...x, ...updated } : x));
        this.edNotas = notas;
        if (this.datosOriginales && this.expandedId() === linea.id) {
          this.datosOriginales = { ...this.datosOriginales, notas: notas || null };
        }
        this.guardando.set(false);
      },
      error: (err) => { this.guardando.set(false); this.error.set(err?.error?.error?.message ?? 'Error'); },
    });
  }

  onClienteChange(c: Cliente | null): void {
    this.clienteSelec.set(c);
    this.errorPanel.set(null);
    if (c) this.editandoCliente.set(false);
  }

  cambiarCliente(): void {
    this.editandoCliente.set(true);
    setTimeout(() => this.selectorCliente?.inputBuscar?.nativeElement.focus());
  }

  whatsappCliente(linea: Linea): void {
    const c = this.clienteSelec();
    this.enviarWhatsapp(c ? { ...linea, cliente_nombre: c.nombre, cliente_telefono: c.telefono } : linea);
  }

  toggleEstadoAbierto(): void {
    this.estadoAbierto.update((v) => !v);
  }

  esEstadoActual(opt: EstadoDef, linea: Linea): boolean {
    return esEstadoActual(opt, linea);
  }
  
  fechaCorta(fecha: string): string {
    const [, m, d] = fecha.split('-');
    return `${d}/${m}`;
  }

  diasDesde = diasDesde;
  haceDias = haceDias;
  iniciales = iniciales;
  enlaceLlamada = enlaceLlamada;

  chipsParaLinea(linea: Linea): EstadoDef[] {
    if (this.verTodos()) return this.estadoOptions;
    const actual = estadoActualDef(linea);
    const sig = siguientesDe(linea);
    return actual ? [actual, ...sig] : sig;
  }

  toggleVerTodos(): void {
    this.verTodos.update((v) => !v);
  }

  abrirPedido(): void {
    this.pedidoAbierto.set(true);
  }

  enviarWhatsapp(linea: Linea): void {
    const tel = limpiarTelefono(linea.cliente_telefono);
    if (!tel) {
      this.error.set('Esta línea no tiene número de teléfono');
      return;
    }
    const texto = mensajeWhatsapp(linea);
    const url = `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
    window.open(url, '_blank');
  }

  async imprimirTicket(linea: Linea): Promise<void> {
    const err = await this.ticketSvc.imprimirCompleto(linea, this.piezasLinea);
    if (err) this.error.set(err);
  }

  async imprimirTicketSimple(linea: Linea): Promise<void> {
    const err = await this.ticketSvc.imprimirSimple(linea);
    if (err) this.error.set(err);
  }

  async imprimirEtiqueta(linea: Linea): Promise<void> {
    const err = await this.etiquetaSvc.imprimirDispositivo(linea);
    if (err) this.error.set(err);
  }

  async imprimirEtiquetaEnvio(linea: Linea): Promise<void> {
    const err = await this.etiquetaSvc.imprimirEnvio(linea);
    if (err) this.error.set(err);
  }

  mostrarToastWa(linea: Linea): void {
    this.toastWa.set(linea);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastWa.set(null), 6000);
  }

  enviarDesdeToast(): void {
    const l = this.toastWa();
    if (l) this.enviarWhatsapp(l);
    this.cerrarToast();
  }

  cerrarToast(): void {
    this.toastWa.set(null);
    if (this.toastTimer) { clearTimeout(this.toastTimer); this.toastTimer = null; }
  }

  cerrarPedido(recargar: boolean): void {
    this.pedidoAbierto.set(false);
    if (recargar) this.cargar();
  }

  abrirTaller(): void { this.tallerAbierto.set(true); }

  cerrarTaller(): void { this.tallerAbierto.set(false); }

  abrirAvisar(): void {
    const est = this.estadoActivo();
    const bt = this.botonActivo();
    if (est?.id === 'reparado_avisado' || bt === 'Reparar + Avisado') {
      this.modoAvisar.set('reparado');
    } else if (est?.id === 'no_reparable_avisado' || bt === 'No reparable') {
      this.modoAvisar.set('no_reparable');
    } else {
      this.modoAvisar.set('todos');
    }
    this.avisarAbierto.set(true);
  }

  cerrarAvisar(recargar: boolean): void {
    this.avisarAbierto.set(false);
    if (recargar) this.cargar();
  }

  formatoDivisor(fecha: string): string {
    let d: Date;
    if (/^\d{4}-\d{2}-\d{2}/.test(fecha)) d = new Date(fecha);
    else if (/^\d{2}\/\d{2}\/\d{4}/.test(fecha)) {
      const [dd, mm, yyyy] = fecha.split('/').map(Number);
      d = new Date(yyyy, mm - 1, dd);
    } else d = new Date(fecha);
    if (isNaN(d.getTime())) return fecha;
    const meses = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
    const dias = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
    return `${dias[d.getDay()]} ${d.getDate()} DE ${meses[d.getMonth()]} DE ${d.getFullYear()}`;
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    const enInput = (() => {
      const t = e.target as HTMLElement;
      return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
    })();
    if (((e.ctrlKey || e.metaKey) && e.key === 'f') || (e.key === '/' && !enInput)) {
      e.preventDefault();
      this.busquedaInput?.nativeElement?.focus();
    }
    if (e.key === 'Escape') {
      if (this.expandedId() !== null) this.cerrarDetalle();
      else if (this.busqueda()) this.limpiarBusqueda();
    }
  }

  private proveedorIdPorNombre(nombre?: string | null): number | null {
    if (!nombre) return null;
    const p = this.proveedores().find((x) => normalizar(x.nombre) === normalizar(nombre));
    return p ? p.id : null;
  }
}
