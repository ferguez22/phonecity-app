import { Linea, Flujo, Fase } from '../models/linea.model';

export type ProveedorAccesorio = 'Apokin' | 'Wephone';
export type TallerEstado = 'Phonestorm' | 'Infotec';

export interface EstadoDef {
  id: string;
  label: string;
  descripcion: string;
  flujo: Flujo;
  fase: Fase;
  avisado: boolean;
  movil_en_tienda: boolean;
  subtipo?: 'venta' | 'compra' | null;
  proveedor?: ProveedorAccesorio | null;
  taller?: TallerEstado | null;
  color: string;
  preservaFlujo?: boolean;
  esEntrada?: boolean;
  ordenEntrada?: number;
  terminal?: boolean;
  siguientes: string[];
}

const COLOR_VENTA = '#F4F3F0';
const COLOR_COMPRA = '#ECEBE6';
const COLOR_FINALIZADO = '#5fe366';
const COLOR_TALLER = '#DCE2F6';

export const ESTADOS: EstadoDef[] = [
  { id: 'reparar', label: 'Reparar', descripcion: 'El móvil está en tienda, pendiente de reparar.', flujo: 'reparacion', fase: 'por_reparar', avisado: false, movil_en_tienda: true, color: '#CFE8AE',esEntrada: true, ordenEntrada: 1,siguientes: ['pedir_pieza_movil','enviar_taller_infotec', 'enviar_taller_phonestorm', 'reparado_avisado', 'no_reparable_avisado', 'no_reparable_entregado', 'cancelado'] },
  { id: 'reparado_avisado', label: 'Reparado - Avisado', descripcion: 'Reparado y cliente avisado; falta que lo recoja.', flujo: 'reparacion', fase: 'reparado', avisado: true, movil_en_tienda: true, color: '#A7D479',siguientes: ['finalizado', 'cancelado'] },
  { id: 'pedir_pieza_movil', label: 'Pedir Pieza Movil en tienda', descripcion: 'Hay que pedir la pieza; el móvil se queda en tienda.', flujo: 'pieza', fase: 'por_pedir', avisado: false, movil_en_tienda: true, color: '#F7E08F', esEntrada: true, ordenEntrada: 2, siguientes: ['pieza_pedida_movil', 'cancelado', 'finalizado'] },
  { id: 'pedir_pieza', label: 'Pedir Pieza', descripcion: 'Hay que pedir la pieza; el cliente se lleva el móvil.', flujo: 'pieza', fase: 'por_pedir', avisado: false, movil_en_tienda: false, color: '#FBEFA8', esEntrada: true, ordenEntrada: 3, siguientes: ['pieza_pedida', 'cancelado', 'finalizado'] },
  { id: 'pieza_pedida_movil', label: 'Pieza pedida - Movil en tienda', descripcion: 'Pieza pedida al proveedor; el móvil espera en tienda.', flujo: 'pieza', fase: 'pedido', avisado: false, movil_en_tienda: true, color: '#F3CB63', siguientes: ['reparar', 'cancelado', 'finalizado'] },
  { id: 'pieza_pedida', label: 'Pieza pedida', descripcion: 'Pieza pedida al proveedor; el móvil lo tiene el cliente.', flujo: 'pieza', fase: 'pedido', avisado: false, movil_en_tienda: false, color: '#F7D98A', siguientes: ['pieza_en_tienda', 'cancelado', 'finalizado'] },
  { id: 'pieza_en_tienda', label: 'Pieza en tienda - avisado', descripcion: 'Ha llegado la pieza y el cliente ya está avisado.', flujo: 'pieza', fase: 'en_tienda', avisado: true, movil_en_tienda: false, color: '#EFB44D', siguientes: ['reparar', 'cancelado', 'finalizado'] },
  { id: 'pedir_acc_apokin', label: 'Pedir accesorio APOKIN', descripcion: 'Hay que pedir el accesorio a Apokin.', flujo: 'accesorio', fase: 'por_pedir', avisado: false, movil_en_tienda: false, proveedor: 'Apokin', color: '#B6E3D9', esEntrada: true, ordenEntrada: 5, siguientes: ['acc_pedido_apokin', 'cancelado', 'finalizado'] },
  { id: 'pedir_acc_wephone', label: 'Pedir accesorio WEPHONE', descripcion: 'Hay que pedir el accesorio a Wephone.', flujo: 'accesorio', fase: 'por_pedir', avisado: false, movil_en_tienda: false, proveedor: 'Wephone', color: '#C7E0F8', esEntrada: true, ordenEntrada: 4, siguientes: ['acc_pedido_wephone', 'cancelado', 'finalizado'] },
  { id: 'acc_pedido_apokin', label: 'Accesorio Pedido APOKIN', descripcion: 'Accesorio pedido a Apokin, pendiente de llegar.', flujo: 'accesorio', fase: 'pedido', avisado: false, movil_en_tienda: false, proveedor: 'Apokin', color: '#82CBBE', siguientes: ['acc_en_tienda_apokin', 'cancelado', 'finalizado'] },
  { id: 'acc_pedido_wephone', label: 'Accesorio Pedido WEPHONE', descripcion: 'Accesorio pedido a Wephone, pendiente de llegar.', flujo: 'accesorio', fase: 'pedido', avisado: false, movil_en_tienda: false, proveedor: 'Wephone', color: '#93C0EE', siguientes: ['acc_en_tienda_wephone', 'cancelado', 'finalizado'] },
  { id: 'acc_en_tienda_apokin', label: 'Accesorio en tienda Avisado APOKIN', descripcion: 'Accesorio de Apokin en tienda; cliente avisado para recogerlo.', flujo: 'accesorio', fase: 'en_tienda', avisado: true, movil_en_tienda: false, proveedor: 'Apokin', color: '#52B0A0', siguientes: ['finalizado', 'cancelado'] },
  { id: 'acc_en_tienda_wephone', label: 'Accesorio en tienda Avisado WEPHONE', descripcion: 'Accesorio de Wephone en tienda; cliente avisado para recogerlo.', flujo: 'accesorio', fase: 'en_tienda', avisado: true, movil_en_tienda: false, proveedor: 'Wephone', color: '#5FA0E0', siguientes: ['finalizado', 'cancelado'] },
  { id: 'no_reparable_avisado', label: 'No se puede reparar - avisado', descripcion: 'No tiene arreglo; cliente avisado, el móvil sigue en tienda.', flujo: 'reparacion', fase: 'no_reparable', avisado: true, movil_en_tienda: true, color: '#F3B6A4', siguientes: ['no_reparable_entregado', 'finalizado', 'cancelado'] },
  { id: 'no_reparable_entregado', label: 'No se puede Reparar - Entregado', descripcion: 'No tiene arreglo y el móvil ya se devolvió.', flujo: 'reparacion', fase: 'no_reparable', avisado: true, movil_en_tienda: false, color: '#DD8770', terminal: true, siguientes: ['finalizado', 'cancelado'] },
  { id: 'cancelado', label: 'Cancelado', descripcion: 'La línea se anuló y no sigue adelante.', flujo: 'reparacion', fase: 'cancelado', avisado: false, movil_en_tienda: false, color: '#D2CEC4', preservaFlujo: true, terminal: true, siguientes: [] },
  { id: 'compra', label: 'Compra de Dispositivo', descripcion: 'La tienda compró un dispositivo a un cliente.', flujo: 'venta', fase: 'entregado', avisado: false, movil_en_tienda: false, subtipo: 'compra', color: COLOR_COMPRA, terminal: true, esEntrada: true, ordenEntrada: 7, siguientes: ['cancelado'] },
  { id: 'venta', label: 'Venta de Dispositivo', descripcion: 'La tienda vendió un dispositivo a un cliente.', flujo: 'venta', fase: 'entregado', avisado: false, movil_en_tienda: false, subtipo: 'venta', color: COLOR_VENTA, terminal: true, esEntrada: true, ordenEntrada: 6, siguientes: ['cancelado'] },
  { id: 'enviar_taller_phonestorm', label: 'Enviar a Taller - Phonestorm', descripcion: 'Hay que enviar el móvil al taller Phonestorm.', flujo: 'reparacion', fase: 'por_enviar_taller', avisado: false, movil_en_tienda: true, taller: 'Phonestorm', color: '#D6D0F5', siguientes: ['enviado_taller_phonestorm', 'cancelado', 'finalizado'] },
  { id: 'enviar_taller_infotec', label: 'Enviar a Taller - Infotec', descripcion: 'Hay que enviar el móvil al taller Infotec.', flujo: 'reparacion', fase: 'por_enviar_taller', avisado: false, movil_en_tienda: true, taller: 'Infotec', color: '#C2CEF2', siguientes: ['enviado_taller_infotec', 'cancelado', 'finalizado'] },
  { id: 'enviado_taller_phonestorm', label: 'Enviado a Taller - Phonestorm', descripcion: 'El móvil está en el taller Phonestorm.', flujo: 'reparacion', fase: 'en_taller', avisado: false, movil_en_tienda: false, taller: 'Phonestorm', color: '#B3A9EC', siguientes: ['reparado_avisado', 'no_reparable_avisado', 'cancelado', 'finalizado'] },
  { id: 'enviado_taller_infotec', label: 'Enviado a Taller - Infotec', descripcion: 'El móvil está en el taller Infotec.', flujo: 'reparacion', fase: 'en_taller', avisado: false, movil_en_tienda: false, taller: 'Infotec', color: '#94A8E5', siguientes: ['reparado_avisado', 'no_reparable_avisado', 'cancelado', 'finalizado'] },
  { id: 'finalizado', label: 'Finalizado', descripcion: 'Trabajo terminado y entregado al cliente.', flujo: 'reparacion', fase: 'entregado', avisado: false, movil_en_tienda: false, color: COLOR_FINALIZADO, preservaFlujo: true, terminal: true, siguientes: [] },
];

export const ESTADO_OPTIONS = ESTADOS;

export function colorEstado(id: string): string | undefined {
  return ESTADOS.find((e) => e.id === id)?.color;
}

function coincide(def: EstadoDef, l: Linea): boolean {
  if (def.flujo !== l.flujo) return false;
  if (def.fase !== l.fase) return false;
  if (def.avisado !== !!l.avisado) return false;
  if (def.movil_en_tienda !== !!l.movil_en_tienda) return false;
  if (def.subtipo != null && def.subtipo !== l.subtipo) return false;
  if (def.proveedor != null && def.proveedor !== l.proveedor_nombre) return false;
  if (def.taller != null && def.taller !== l.taller) return false;
  return true;
}

function coincideTerminal(def: EstadoDef, l: Linea): boolean {
  if (l.fase !== def.fase) return false;
  if (def.fase === 'entregado' && l.flujo === 'venta') return false;
  return true;
}

function matchEstado(l: Linea): EstadoDef | null {
  for (const def of ESTADOS) {
    const ok = def.preservaFlujo ? coincideTerminal(def, l) : coincide(def, l);
    if (ok) return def;
  }
  return null;
}

export function esEstadoActual(def: EstadoDef, l: Linea): boolean {
  if (def.preservaFlujo) return coincideTerminal(def, l);
  return coincide(def, l);
}

function accesorioGenerico(fase: Fase): string {
  if (fase === 'por_pedir') return 'Pedir Accesorio';
  if (fase === 'pedido') return 'Accesorio Pedido';
  if (fase === 'en_tienda') return 'Accesorio en tienda - Avisado';
  return 'Accesorio';
}

function accesorioColor(fase: Fase): string {
  if (fase === 'por_pedir') return '#9FC5E8';
  if (fase === 'pedido') return '#6FA8DC';
  if (fase === 'en_tienda') return '#6FA8DC';
  return '#9FC5E8';
}

export function getEtiqueta(l: Linea): string {
  if (l.flujo === 'venta' && l.fase === 'entregado') {
    return l.subtipo === 'compra' ? 'Compra de Dispositivo' : 'Venta de Dispositivo';
  }
  if (l.fase === 'entregado') return 'Finalizado';
  const def = matchEstado(l);
  if (def) return def.label;
  if (l.flujo === 'accesorio') return accesorioGenerico(l.fase);
  return faseLabelSimple(l.fase);
}

export function getColor(l: Linea): string {
  if (l.flujo === 'venta' && l.fase === 'entregado') {
    return l.subtipo === 'compra' ? COLOR_COMPRA : COLOR_VENTA;
  }
  if (l.fase === 'entregado') return COLOR_FINALIZADO;
  const def = matchEstado(l);
  if (def) return def.color;
  if (l.flujo === 'accesorio') return accesorioColor(l.fase);
  if (l.flujo === 'reparacion' && (l.fase === 'por_enviar_taller' || l.fase === 'en_taller')) {
    return COLOR_TALLER;
  }
  return '#FFFFFF';
}

function faseLabelSimple(fase: Fase): string {
  const m: Record<string, string> = {
    por_reparar: 'Reparar',
    reparado: 'Reparado - Avisado',
    por_enviar_taller: 'Enviar a taller',
    en_taller: 'Enviado a taller',
    no_reparable: 'No se puede reparar',
    cancelado: 'Cancelado',
    por_pedir: 'Pedir',
    pedido: 'Pedido',
    en_tienda: 'En tienda',
    entregado: 'Finalizado',
  };
  return m[fase] ?? fase;
}

export function etiquetaHistorialFase(fase: string, avisado: number, movil: number): string {
  const base: Record<string, string> = {
    por_pedir: 'Pedir',
    pedido: 'Pedido',
    en_tienda: 'En tienda',
    por_reparar: 'Reparando',
    por_enviar_taller: 'Enviar a taller',
    en_taller: 'En taller',
    reparado: 'Reparado - Avisado',
    entregado: 'Finalizado',
    cancelado: 'Cancelado',
    no_reparable: 'No se puede reparar',
  };
  let label = base[fase] ?? fase;
  if (avisado && fase === 'no_reparable') {
    label = movil ? 'No se puede reparar - Avisado' : 'No se puede reparar - Entregado';
  }
  return label;
}

export function etiquetaHistorialCompleta(h: {
  flujo: string | null;
  fase: string;
  avisado: number;
  movil_en_tienda: number;
  subtipo: string | null;
  taller: string | null;
  proveedor_nombre: string | null;
}): string {
  if (h.flujo == null) {
    return etiquetaHistorialFase(h.fase, h.avisado, h.movil_en_tienda);
  }
  const fake = {
    flujo: h.flujo,
    fase: h.fase,
    avisado: h.avisado,
    movil_en_tienda: h.movil_en_tienda,
    subtipo: h.subtipo,
    taller: h.taller,
    proveedor_nombre: h.proveedor_nombre,
  } as unknown as Linea;
  return getEtiqueta(fake);
}

export const ESTADOS_ENTRADA: EstadoDef[] = ESTADOS
  .filter((e) => e.esEntrada)
  .sort((a, b) => (a.ordenEntrada ?? 99) - (b.ordenEntrada ?? 99));

export function estadoActualDef(l: Linea): EstadoDef | null {
  if (l.flujo === 'venta' && l.fase === 'entregado') {
    const id = l.subtipo === 'compra' ? 'compra' : 'venta';
    return ESTADOS.find((e) => e.id === id) ?? null;
  }
  if (l.fase === 'entregado') return ESTADOS.find((e) => e.id === 'finalizado') ?? null;
  return matchEstado(l);
}

export function descripcionEstado(l: Linea): string {
  return estadoActualDef(l)?.descripcion ?? '';
}

export function tituloEstado(l: Linea): string {
  const d = descripcionEstado(l);
  return d ? `${getEtiqueta(l)}: ${d}` : getEtiqueta(l);
}

export function esTerminal(l: Linea): boolean {
  const def = estadoActualDef(l);
  if (def) return !!def.terminal;
  return l.fase === 'entregado' || l.fase === 'cancelado';
}

export function siguientesDe(l: Linea): EstadoDef[] {
  const actual = estadoActualDef(l);
  if (!actual) return [];
  return actual.siguientes
    .map((id) => ESTADOS.find((e) => e.id === id))
    .filter((e): e is EstadoDef => !!e);
}

const PLANTILLAS_WA: Record<string, (l: Linea) => string> = {
  reparado: (l) =>`Hola ${l.cliente_nombre || ''}! Soy Fernando de PhoneCity. Ya hemos reparado tu ${l.modelo || 'dispositivo'}, puedes pasarte por la tienda a recogerlo cuando quieras!`,
  no_reparable: (l) =>`Hola ${l.cliente_nombre || ''}! Soy Fernando de PhoneCity. Lamentablemente no hemos podido reparar tu ${l.modelo || 'dispositivo'} con problema ${l.problema_o_pieza || ''}, puedes pasarte por la tienda a recogerlo cuando quieras! Esperamos poder ayudarte en otra ocasión!`,
  pieza_en_tienda: (l) =>`Hola ${l.cliente_nombre || ''}! Soy Fernando de PhoneCity. Ya tenemos ${l.problema_o_pieza ? `la pieza: ${l.problema_o_pieza}` : 'la pieza'} de tu ${l.modelo || 'dispositivo'}, puedes pasarte por la tienda cuando quieras.`,
  acc_en_tienda: (l) =>`Hola ${l.cliente_nombre || ''}! Soy Fernando de PhoneCity. Ya tenemos ${l.problema_o_pieza ? `el accesorio: ${l.problema_o_pieza}` : 'el accesorio'} de tu ${l.modelo || 'dispositivo'} en tienda, puedes pasarte por la tienda a recogerlo cuando quieras!`,
};

// Devuelve la clave de plantilla específica si el estado actual la tiene
function claveMensaje(l: Linea): string | null {
  if (l.flujo === 'reparacion' && l.fase === 'reparado') return 'reparado';
  if (l.flujo === 'reparacion' && l.fase === 'no_reparable') return 'no_reparable';
  if (l.flujo === 'pieza' && l.fase === 'en_tienda') return 'pieza_en_tienda';
  if (l.flujo === 'accesorio' && l.fase === 'en_tienda') return 'acc_en_tienda';
  return null;
}

export function tieneMensajeEspecifico(l: Linea): boolean {
  return claveMensaje(l) !== null;
}

export function mensajeWhatsapp(l: Linea): string {
  const clave = claveMensaje(l);
  if (clave) return PLANTILLAS_WA[clave](l);
  return `Hola ${l.cliente_nombre || ''}! Soy Fernando de PhoneCity.`;
}
export type EstadoPaso = 'hecho' | 'actual' | 'pendiente';

export interface Paso {
  id: string;
  corto: string;
  descripcion: string;
  color: string;
  estado: EstadoPaso;
}

const NOMBRES_CORTOS: Record<string, string> = {
  reparar: 'Reparar',
  reparado_avisado: 'Reparado',
  finalizado: 'Finalizado',
  enviar_taller_phonestorm: 'Enviar a taller',
  enviar_taller_infotec: 'Enviar a taller',
  enviado_taller_phonestorm: 'En taller',
  enviado_taller_infotec: 'En taller',
  no_reparable_avisado: 'No reparable',
  no_reparable_entregado: 'Entregado',
  pedir_pieza_movil: 'Pedir',
  pedir_pieza: 'Pedir',
  pieza_pedida_movil: 'Pedida',
  pieza_pedida: 'Pedida',
  pieza_en_tienda: 'En tienda',
  pedir_acc_apokin: 'Pedir',
  pedir_acc_wephone: 'Pedir',
  acc_pedido_apokin: 'Pedido',
  acc_pedido_wephone: 'Pedido',
  acc_en_tienda_apokin: 'En tienda',
  acc_en_tienda_wephone: 'En tienda',
  cancelado: 'Cancelado',
  venta: 'Venta',
  compra: 'Compra',
};

function caminoDe(l: Linea): string[] {
  if (l.flujo === 'venta') return [l.subtipo === 'compra' ? 'compra' : 'venta'];
  if (l.flujo === 'accesorio') {
    const p = l.proveedor_nombre === 'Apokin' ? 'apokin' : 'wephone';
    return [`pedir_acc_${p}`, `acc_pedido_${p}`, `acc_en_tienda_${p}`, 'finalizado'];
  }
  if (l.flujo === 'pieza') {
    return l.movil_en_tienda
      ? ['pedir_pieza_movil', 'pieza_pedida_movil', 'reparar']
      : ['pedir_pieza', 'pieza_pedida', 'pieza_en_tienda', 'finalizado'];
  }
  if (l.fase === 'no_reparable') return ['reparar', 'no_reparable_avisado', 'no_reparable_entregado'];
  if (l.taller) {
    const t = l.taller.toLowerCase();
    return ['reparar', `enviar_taller_${t}`, `enviado_taller_${t}`, 'reparado_avisado', 'finalizado'];
  }
  return ['reparar', 'reparado_avisado', 'finalizado'];
}

function pasoDe(def: EstadoDef, estado: EstadoPaso): Paso {
  return { id: def.id, corto: NOMBRES_CORTOS[def.id] ?? def.label, descripcion: def.descripcion, color: def.color, estado };
}

function pasoSuelto(l: Linea): Paso {
  const def = estadoActualDef(l);
  return {
    id: def?.id ?? 'actual',
    corto: (def && NOMBRES_CORTOS[def.id]) ?? getEtiqueta(l),
    descripcion: tituloEstado(l),
    color: getColor(l),
    estado: 'actual',
  };
}

export function pasosDe(l: Linea): Paso[] {
  if (l.fase === 'cancelado') return [pasoSuelto(l)];
  const defs = caminoDe(l)
    .map((id) => ESTADOS.find((e) => e.id === id))
    .filter((e): e is EstadoDef => !!e);
  const actual = estadoActualDef(l);
  let i = actual ? defs.findIndex((d) => d.id === actual.id) : -1;
  if (i === -1 && !actual) i = defs.findIndex((d) => d.fase === l.fase);
  if (i === -1) {
    const previos = defs.map((d) => pasoDe(d, 'hecho'));
    return [...previos, pasoSuelto(l)];
  }
  return defs.map((d, j) => pasoDe(d, j < i ? 'hecho' : j === i ? 'actual' : 'pendiente'));
}

export function colorHistorial(h: {
  flujo: string | null;
  fase: string;
  avisado: number;
  movil_en_tienda: number;
  subtipo: string | null;
  taller: string | null;
  proveedor_nombre: string | null;
}): string {
  const fake = { ...h, flujo: h.flujo ?? 'reparacion' } as unknown as Linea;
  return getColor(fake);
}
