export type Flujo = 'reparacion' | 'pieza' | 'accesorio' | 'venta';

export type Fase =
  | 'por_pedir'
  | 'pedido'
  | 'en_tienda'
  | 'por_reparar'
  | 'por_enviar_taller'
  | 'en_taller'
  | 'reparado'
  | 'entregado'
  | 'cancelado'
  | 'no_reparable';

export type TipoCobro = 'normal' | 'garantia' | 'presupuesto_taller';
export type Taller = 'Phonestorm' | 'Infotec';

export interface Pieza {
  id?: number;
  linea_id?: number;
  descripcion: string;
  importe: number | null;
  orden?: number;
}

export interface Linea {
  id: number;
  tienda_id: number;
  ejercicio: number;
  numero: number;
  flujo: Flujo;
  fase: Fase;
  // OJO: MariaDB devuelve los boolean como 0/1
  avisado: number;
  movil_en_tienda: number;
  modelo: string | null;
  problema_o_pieza: string | null;
  notas: string | null;
  importe: number | null;
  tipo_cobro: TipoCobro;
  fecha_entrada: string | null;
  fecha_pedido: string | null;
  fecha_recogida_prevista: string | null;
  fecha_ultimo_aviso: string | null;
  fecha_primer_aviso?: string | null;
  proveedor_id: number | null;
  taller: Taller | null;
  fecha_envio_taller: string | null;
  fecha_retorno_taller: string | null;
  cliente_id: number | null;
  linea_origen_id: number | null;
  subtipo: 'venta' | 'compra' | null;

  // Solo llega en getById; los listados no las adjuntan por peso
  piezas?: Pieza[];

  // Contador calculado en el SQL del listado
  num_piezas?: number;
  
  // Flag solo presente con incluir_historial=true (0/1 desde MariaDB)
  es_historico?: number;

  // Campos que llegan del LEFT JOIN con cliente (NULL = TIENDA)
  cliente_nombre: string | null;
  cliente_telefono: string | null;
  proveedor_nombre: string | null;

  // Flag de respuesta al pasar a 'entregado' (borrado RGPD de credenciales)
  credenciales_borradas?: boolean;
}
