import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonIcon,
  IonFooter,
  IonSpinner,
  IonButton,
  AlertController,
  ActionSheetController
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  homeOutline,
  clipboard,
  personOutline,
  ellipsisVertical
} from 'ionicons/icons';
import { PedidoService } from '../../services/pedido';
import { UsuarioService } from '../../services/usuario';
import { Pedido, EstadoPedido } from '../../models/pedido.model';

@Component({
  selector: 'app-mis-pedidos',
  templateUrl: './mis-pedidos.page.html',
  styleUrls: ['./mis-pedidos.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonIcon,
    IonFooter,
    IonSpinner,
    IonButton
  ]
})
export class MisPedidosPage implements OnInit {
  private pedidoService = inject(PedidoService);
  private usuarioService = inject(UsuarioService);
  private router = inject(Router);
  private alertCtrl = inject(AlertController);
  private actionSheetCtrl = inject(ActionSheetController);

  todosLosPedidos: Pedido[] = [];
  pedidosFiltrados: Pedido[] = [];

  filtroEstado: 'todos' | 'activos' = 'todos';
  cargando = false;
  errorCarga = '';

  constructor() {
    addIcons({
      homeOutline,
      clipboard,
      personOutline,
      ellipsisVertical
    });
  }

  ngOnInit() {
    this.cargarPedidos();
  }

  ionViewWillEnter() {
    this.cargarPedidos();
  }

  cargarPedidos() {
    this.cargando = true;
    this.errorCarga = '';

    const usuario = this.usuarioService.obtenerUsuario();
    const correo = (usuario.correo || usuario.email || '').trim().toLowerCase();

    const locales = this.obtenerTodosLosLocales(correo);
    this.todosLosPedidos = locales;
    this.aplicarFiltros();
    this.cargando = false;
  }

  private obtenerTodosLosLocales(correo?: string): Pedido[] {
    const desdeServicio = correo
      ? this.pedidoService.obtenerTodos(correo)
      : this.pedidoService.obtenerTodos();

    const ultimoRaw = localStorage.getItem('pipas_ultimo_pedido');
    if (!ultimoRaw) return desdeServicio;

    try {
      const ultimo: Pedido = JSON.parse(ultimoRaw);
      if (
        correo &&
        ultimo.usuarioCorreo &&
        ultimo.usuarioCorreo.toLowerCase().trim() !== correo
      ) {
        return desdeServicio;
      }
      return this.fusionarSinDuplicados(desdeServicio, [ultimo]);
    } catch {
      return desdeServicio;
    }
  }

  private fusionarSinDuplicados(listaA: Pedido[], listaB: Pedido[]): Pedido[] {
    const mapa = new Map<string, Pedido>();

    for (const p of [...listaA, ...listaB]) {
      if (!p) continue;
      const clave = String(p.folio || p.id || `${p.fecha}-${p.direccion}`);
      if (!mapa.has(clave)) {
        mapa.set(clave, p);
      }
    }

    return Array.from(mapa.values());
  }

  private obtenerTimestampCreacion(p: any): number {
    if (p.creadoEn) {
      const ts = new Date(p.creadoEn).getTime();
      if (!Number.isNaN(ts)) return ts;
    }
    const idNum = Number(String(p.id || '').replace(/[^0-9]/g, ''));
    if (Number.isFinite(idNum) && idNum > 0) return idNum;

    if (p.fecha) {
      const tsFecha = new Date(p.fecha).getTime();
      if (!Number.isNaN(tsFecha)) return tsFecha;
    }
    return 0;
  }

  cambiarFiltroEstado(nuevoFiltro: 'todos' | 'activos') {
    this.filtroEstado = nuevoFiltro;
    this.aplicarFiltros();
  }

  esEstadoActivo(estado: EstadoPedido | string): boolean {
    const e = (estado || '').toLowerCase();
    return e === 'pendiente' || e === 'en_camino';
  }

  esEstadoVerde(estado: EstadoPedido | string): boolean {
    const e = (estado || '').toLowerCase();
    return e === 'en_camino' || e === 'entregado';
  }

  aplicarFiltros() {
    let lista = [...this.todosLosPedidos];

    if (this.filtroEstado === 'activos') {
      lista = lista.filter((p) => this.esEstadoActivo(p.estado));
    }

    // Ordena estrictamente del último creado al primero creado
    lista.sort((a, b) => {
      const tsA = this.obtenerTimestampCreacion(a);
      const tsB = this.obtenerTimestampCreacion(b);
      if (tsB !== tsA) return tsB - tsA;
      return String(b.folio || b.id || '').localeCompare(String(a.folio || a.id || ''));
    });

    this.pedidosFiltrados = lista;
  }

  obtenerDescripcionLitros(pedido: Pedido): string {
    if (pedido.cantidad_litros !== undefined && pedido.cantidad_litros !== null) {
      return `${Number(pedido.cantidad_litros).toLocaleString()} litros`;
    }
    if (pedido.items && pedido.items.length > 0) {
      return pedido.items
        .map((i) => `${Number(i.capacidadLitros || i.cantidad || 10000).toLocaleString()} litros`)
        .join(', ');
    }
    return '10,000 litros';
  }

  formatearEstado(estado: EstadoPedido | string): string {
    switch ((estado || '').toLowerCase()) {
      case 'en_camino':
        return 'En proceso';
      case 'entregado':
        return 'Entregado';
      case 'cancelado':
        return 'Cancelado';
      case 'pendiente':
      default:
        return 'Pendiente';
    }
  }

  verDetalle(pedido: Pedido) {
    localStorage.setItem('pipas_juarez_pedido_detalle', JSON.stringify(pedido));
    this.router.navigateByUrl('/detalle-pedido');
  }

  private async mostrarErrorAlert(mensaje: string) {
    const alert = await this.alertCtrl.create({
      header: 'Error',
      message: mensaje,
      buttons: ['Aceptar']
    });
    await alert.present();
  }

  async abrirOpcionesPedido(event: Event, pedido: Pedido) {
    event.stopPropagation();

    const sheet = await this.actionSheetCtrl.create({
      header: `Pedido #${pedido.folio}`,
      buttons: [
        {
          text: 'Ver detalle',
          handler: () => this.verDetalle(pedido),
        },
        {
          text: 'Editar fecha o dirección',
          handler: () => this.editarPedido(pedido),
        },
        {
          text: 'Marcar "En proceso"',
          handler: () => {
            this.cargando = true;
            this.pedidoService.cambiarEstado(pedido.id, 'en_camino').subscribe({
              next: () => this.cargarPedidos(),
              error: () => {
                this.cargando = false;
                this.mostrarErrorAlert('No se pudo actualizar el estado del pedido.');
              }
            });
          },
        },
        {
          text: 'Marcar "Entregado"',
          handler: () => {
            this.cargando = true;
            this.pedidoService.cambiarEstado(pedido.id, 'entregado').subscribe({
              next: () => this.cargarPedidos(),
              error: () => {
                this.cargando = false;
                this.mostrarErrorAlert('No se pudo marcar el pedido como entregado.');
              }
            });
          },
        },
        {
          text: 'Eliminar pedido',
          role: 'destructive',
          handler: () => this.confirmarEliminar(pedido),
        },
        {
          text: 'Cancelar',
          role: 'cancel',
        },
      ],
    });
    await sheet.present();
  }

  async editarPedido(pedido: Pedido) {
    const alert = await this.alertCtrl.create({
      header: `Editar #${pedido.folio}`,
      inputs: [
        {
          name: 'fecha',
          type: 'date',
          value: pedido.fecha,
        },
        {
          name: 'horario',
          type: 'text',
          value: pedido.horario,
          placeholder: 'Ej: 09:00 - 11:00',
        },
        {
          name: 'direccion',
          type: 'text',
          value: pedido.direccion,
          placeholder: 'Dirección de entrega',
        },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (data) => {
            this.cargando = true;
            this.pedidoService.actualizarPedido(pedido.id, {
              fecha: data.fecha || pedido.fecha,
              horario: data.horario || pedido.horario,
              direccion: data.direccion || pedido.direccion,
            }).subscribe({
              next: () => this.cargarPedidos(),
              error: () => {
                this.cargando = false;
                this.mostrarErrorAlert('No se pudieron guardar los cambios.');
              }
            });
          },
        },
      ],
    });
    await alert.present();
  }

  async confirmarEliminar(pedido: Pedido) {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar pedido',
      message: `¿Deseas eliminar el pedido #${pedido.folio}?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.cargando = true;
            this.pedidoService.eliminarPedido(pedido.id).subscribe({
              next: () => {
                localStorage.removeItem('pipas_ultimo_pedido');
                this.cargarPedidos();
              },
              error: () => {
                this.cargando = false;
                this.mostrarErrorAlert('No se pudo eliminar el pedido.');
              }
            });
          },
        },
      ],
    });
    await alert.present();
  }
}