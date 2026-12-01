export type EstadoPedido = 'pendiente' | 'en_camino' | 'entregado' | 'cancelado';

export interface ItemPedido {
  capacidadLitros: number;
  cantidad: number;
  precioUnitario: number;
  importe: number;
  capacidad?: string;
  subtotal?: number;
}

export interface Pedido {
cantidad_litros: string|number;
  id: string;
  folio: string;
  usuarioCorreo: string;
  fecha: string;
  horario: string;
  direccion: string;
  items: ItemPedido[];
  subtotal: number;
  iva: number;
  total: number;
  estado: EstadoPedido;
  metodoPago: string;
  folioRecibo?: string;
  estadoPago?: 'pendiente' | 'exito' | 'fallo';
  creadoEn: string;
}