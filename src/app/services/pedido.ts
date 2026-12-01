import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Pedido, ItemPedido, EstadoPedido } from '../models/pedido.model';

@Injectable({
  providedIn: 'root',
})
export class PedidoService {
  private readonly STORAGE_KEY = 'pipas_juarez_pedidos';
  private readonly BORRADOR_KEY = 'pipas_juarez_borrador';
  private readonly HISTORIAL_KEY = 'pipas_juarez_historial';
  private readonly TASA_IVA = 0.16;

  private pedidos: Pedido[] = [];

  constructor() {
    this.cargarDesdeStorage();
  }

  // --- PERSISTENCIA / CACHÉ LOCAL ---

  private cargarDesdeStorage(): void {
    const data = localStorage.getItem(this.STORAGE_KEY);
    this.pedidos = data ? JSON.parse(data) : [];
  }

  private guardarEnStorage(): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.pedidos));
  }

  private normalizarId(id: string | number): string {
    return String(id).replace(/[^0-9]/g, '') || String(id);
  }

  private obtenerTimestampCreacion(p: any): number {
    if (p.creadoEn) {
      const ts = new Date(p.creadoEn).getTime();
      if (!Number.isNaN(ts)) return ts;
    }
    const idNum = Number(this.normalizarId(p.id));
    return Number.isFinite(idNum) ? idNum : 0;
  }

  private registrarEventoHistorial(
    pedidoId: string,
    estadoAnterior: string | null,
    estadoNuevo: string,
    comentario: string
  ): void {
    const raw = localStorage.getItem(this.HISTORIAL_KEY);
    const historialMap: Record<string, any[]> = raw ? JSON.parse(raw) : {};
    const key = this.normalizarId(pedidoId);

    if (!historialMap[key]) {
      historialMap[key] = [];
    }

    historialMap[key].push({
      id_historial: Date.now(),
      id_servicio: key,
      estado_anterior: estadoAnterior,
      estado_nuevo: estadoNuevo,
      comentario,
      fecha_cambio: new Date().toISOString(),
    });

    localStorage.setItem(this.HISTORIAL_KEY, JSON.stringify(historialMap));
  }

  // --- CÁLCULO DE TOTALES (SUBTOTAL + IVA 16% + TOTAL) ---

  calcularTotales(items: ItemPedido[]): { subtotal: number; iva: number; total: number } {
    const subtotal = items.reduce((acc, item) => {
      const importe = item.cantidad * item.precioUnitario;
      item.importe = Number(importe.toFixed(2));
      return acc + item.importe;
    }, 0);

    const iva = Number((subtotal * this.TASA_IVA).toFixed(2));
    const total = Number((subtotal + iva).toFixed(2));

    return {
      subtotal: Number(subtotal.toFixed(2)),
      iva,
      total,
    };
  }

  private generarFolio(): string {
    const anio = new Date().getFullYear();
    const consecutivo = (this.pedidos.length + 1).toString().padStart(4, '0');
    const aleatorio = Math.floor(100 + Math.random() * 900);
    return `PJ-${anio}-${consecutivo}-${aleatorio}`;
  }

  // --- FLUJO DE BORRADOR (solicitar-cantidad -> direccion -> fecha -> resumen) ---

  guardarBorrador(datosParciales: Partial<Pedido>): void {
    const actual = this.obtenerBorrador();
    const actualizado = { ...actual, ...datosParciales };
    localStorage.setItem(this.BORRADOR_KEY, JSON.stringify(actualizado));
  }

  obtenerBorrador(): Partial<Pedido> {
    const data = localStorage.getItem(this.BORRADOR_KEY);
    return data ? JSON.parse(data) : { items: [] };
  }

  limpiarBorrador(): void {
    localStorage.removeItem(this.BORRADOR_KEY);
    localStorage.removeItem('pipas_borrador_pedido');
  }

  // --- OPERACIONES CRUD 100% LOCALES (LOCALSTORAGE) ---

  // 1. READ: Devuelve los pedidos del usuario desde localStorage (más reciente primero)
  cargarPedidosDesdeApi(usuarioCorreo?: string): Observable<Pedido[]> {
    return of(this.obtenerTodos(usuarioCorreo));
  }

  obtenerTodos(usuarioCorreo?: string): Pedido[] {
    this.cargarDesdeStorage();
    let lista = [...this.pedidos];

    if (usuarioCorreo) {
      const correoLimpio = usuarioCorreo.toLowerCase().trim();
      lista = lista.filter(
        (p) => (p.usuarioCorreo || '').toLowerCase().trim() === correoLimpio
      );
    }

    return lista.sort(
      (a, b) => this.obtenerTimestampCreacion(b) - this.obtenerTimestampCreacion(a)
    );
  }

  obtenerPorId(id: string): Pedido | undefined {
    this.cargarDesdeStorage();
    const idLimpio = this.normalizarId(id);
    return this.pedidos.find(
      (p) => this.normalizarId(p.id) === idLimpio || p.id === id
    );
  }

  // 2. CREATE: Guarda el pedido en localStorage y registra su evento inicial
  crearPedido(datos: {
    usuarioCorreo: string;
    fecha: string;
    horario: string;
    direccion: string;
    items: ItemPedido[];
    metodoPago?: string;
    folioRecibo?: string;
  }): Observable<Pedido> {
    this.cargarDesdeStorage();
    const { subtotal, iva, total } = this.calcularTotales(datos.items);
    const nuevoId = String(Date.now());
    const folio = datos.folioRecibo || this.generarFolio();

    const nuevoPedido = {
      id: nuevoId,
      folio,
      usuarioCorreo: (datos.usuarioCorreo || '').toLowerCase().trim(),
      fecha: datos.fecha,
      horario: datos.horario,
      direccion: datos.direccion,
      items: datos.items,
      subtotal,
      iva,
      total,
      estado: 'Pendiente' as EstadoPedido,
      metodoPago: datos.metodoPago || 'Efectivo contra entrega',
      folioRecibo: datos.folioRecibo || folio,
      estadoPago: 'Pagado',
      creadoEn: new Date().toISOString(),
    } as unknown as Pedido;

    this.pedidos.unshift(nuevoPedido);
    this.guardarEnStorage();
    this.registrarEventoHistorial(nuevoId, null, 'Pendiente', 'Pedido registrado y confirmado');
    this.limpiarBorrador();

    return of(nuevoPedido);
  }

  // 3. UPDATE: Actualiza el pedido en localStorage y registra cambio de estado si aplica
  actualizarPedido(id: string, cambios: Partial<Pedido>): Observable<Pedido> {
    this.cargarDesdeStorage();
    const idNumerico = this.normalizarId(id);
    const index = this.pedidos.findIndex(
      (p) => this.normalizarId(p.id) === idNumerico || p.id === id
    );

    if (index === -1) {
      throw new Error('Pedido no encontrado');
    }

    const anterior = this.pedidos[index];
    const actualizado: Pedido = {
      ...anterior,
      ...cambios,
    };

    if (cambios.items) {
      const totales = this.calcularTotales(cambios.items);
      actualizado.subtotal = totales.subtotal;
      actualizado.iva = totales.iva;
      actualizado.total = totales.total;
    }

    this.pedidos[index] = actualizado;
    this.guardarEnStorage();

    if (cambios.estado && cambios.estado !== anterior.estado) {
      this.registrarEventoHistorial(
        idNumerico,
        anterior.estado,
        cambios.estado,
        `Estado actualizado a ${cambios.estado}`
      );
    }

    return of(actualizado);
  }

  cambiarEstado(id: string, nuevoEstado: EstadoPedido): Observable<Pedido> {
    return this.actualizarPedido(id, { estado: nuevoEstado });
  }

  // 4. DELETE: Elimina el pedido de localStorage
  eliminarPedido(id: string): Observable<{ ok: boolean }> {
    this.cargarDesdeStorage();
    const idNumerico = this.normalizarId(id);
    this.pedidos = this.pedidos.filter(
      (p) => this.normalizarId(p.id) !== idNumerico && p.id !== id
    );
    this.guardarEnStorage();
    return of({ ok: true });
  }

  // 5. READ HISTORIAL: Devuelve el historial guardado localmente
  obtenerHistorial(id: string): Observable<any[]> {
    const raw = localStorage.getItem(this.HISTORIAL_KEY);
    const historialMap: Record<string, any[]> = raw ? JSON.parse(raw) : {};
    const key = this.normalizarId(id);
    return of(historialMap[key] || []);
  }

  // --- ORDENAMIENTO Y FILTRADO PARA MIS-PEDIDOS ---

  filtrarYOrdenar(
    lista: Pedido[],
    opciones: {
      estado?: EstadoPedido | 'todos';
      fechaDesde?: string;
      fechaHasta?: string;
      orden?: 'recientes' | 'antiguos' | 'mayor_total';
    }
  ): Pedido[] {
    let resultado = [...lista];

    if (opciones.estado && opciones.estado !== 'todos') {
      resultado = resultado.filter(
        (p) => (p.estado || '').toLowerCase() === opciones.estado!.toLowerCase()
      );
    }

    if (opciones.fechaDesde) {
      resultado = resultado.filter((p) => p.fecha >= opciones.fechaDesde!);
    }
    if (opciones.fechaHasta) {
      resultado = resultado.filter((p) => p.fecha <= opciones.fechaHasta!);
    }

    switch (opciones.orden) {
      case 'antiguos':
        resultado.sort(
          (a, b) => this.obtenerTimestampCreacion(a) - this.obtenerTimestampCreacion(b)
        );
        break;
      case 'mayor_total':
        resultado.sort((a, b) => b.total - a.total);
        break;
      case 'recientes':
      default:
        resultado.sort(
          (a, b) => this.obtenerTimestampCreacion(b) - this.obtenerTimestampCreacion(a)
        );
        break;
    }

    return resultado;
  }
}