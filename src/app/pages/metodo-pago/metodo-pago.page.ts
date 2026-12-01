import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonButtons,
  IonBackButton,
  IonTitle,
  IonContent,
  IonInput,
  IonButton,
  IonSpinner,
  IonFooter,
  IonIcon,
  AlertController
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { home, clipboardOutline, person } from 'ionicons/icons';
import { UsuarioService } from '../../services/usuario';
import { PedidoService } from '../../services/pedido';
import { ItemPedido } from '../../models/pedido.model';

@Component({
  selector: 'app-metodo-pago',
  templateUrl: './metodo-pago.page.html',
  styleUrls: ['./metodo-pago.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonInput,
    IonButton,
    IonSpinner,
    IonFooter,
    IonIcon
  ]
})
export class MetodoPagoPage implements OnInit {
  private router = inject(Router);
  private alertController = inject(AlertController);
  private usuarioService = inject(UsuarioService);
  private pedidoService = inject(PedidoService);

  metodoSeleccionado: 'tarjeta' | 'efectivo' = 'tarjeta';
  litrosPedido: number = 0;
  totalPagar: number = 0;

  nombreTitular: string = '';
  numeroTarjeta: string = '';
  vencimiento: string = '';
  cvv: string = '';
  cargando: boolean = false;

  private readonly precioPorLitro = 0.18;

  constructor() {
    addIcons({ home, clipboardOutline, person });
  }

  ngOnInit() {
    this.cargarResumenBorrador();
  }

  ionViewWillEnter() {
    this.cargarResumenBorrador();
  }

  private obtenerBorradorCombinado(): any {
    const borradorJuarez = JSON.parse(localStorage.getItem('pipas_juarez_borrador') || '{}');
    const borradorLegacy = JSON.parse(localStorage.getItem('pipas_borrador_pedido') || '{}');
    return { ...borradorLegacy, ...borradorJuarez };
  }

  private cargarResumenBorrador() {
    const borrador = this.obtenerBorradorCombinado();
    const usuario = this.usuarioService.obtenerUsuario();

    const litrosItem = borrador.items?.[0]?.capacidadLitros;
    this.litrosPedido = Number(litrosItem || borrador.cantidadLitros || borrador.litros) || 5000;
    this.totalPagar = borrador.total
      ? Number(borrador.total)
      : Number((this.litrosPedido * this.precioPorLitro * 1.16).toFixed(2));

    if (!this.nombreTitular && usuario?.nombre) {
      this.nombreTitular = usuario.nombre;
    }
  }

  llenarDemoValida() {
    const usuario = this.usuarioService.obtenerUsuario();
    this.nombreTitular = usuario?.nombre || 'Cliente Pipas Juárez';
    this.numeroTarjeta = '4242424242424242';
    this.vencimiento = '12/29';
    this.cvv = '123';
  }

  llenarDemoDeclinada() {
    const usuario = this.usuarioService.obtenerUsuario();
    this.nombreTitular = usuario?.nombre || 'Cliente Pipas Juárez';
    this.numeroTarjeta = '4000000000000002';
    this.vencimiento = '12/29';
    this.cvv = '999';
  }

  async confirmarYPagar() {
    if (this.metodoSeleccionado === 'tarjeta') {
      if (
        !this.nombreTitular.trim() ||
        this.numeroTarjeta.trim().length < 15 ||
        !this.vencimiento.trim() ||
        this.cvv.trim().length < 3
      ) {
        await this.mostrarAlerta('Datos incompletos', 'Por favor completa todos los datos de tu tarjeta.');
        return;
      }

      if (this.numeroTarjeta.trim().endsWith('0002')) {
        await this.mostrarAlerta('Pago declinado', 'La tarjeta fue rechazada. Intenta con otra tarjeta o paga en efectivo.');
        return;
      }
    }

    const usuario = this.usuarioService.obtenerUsuario();
    if (!usuario?.correo) {
      await this.mostrarAlerta('Sesión requerida', 'Inicia sesión nuevamente para registrar tu pedido.');
      return;
    }

    const borrador = this.obtenerBorradorCombinado();
    const subtotalBase = Number(borrador.subtotal ?? (this.totalPagar / 1.16).toFixed(2));

    const items: ItemPedido[] =
      Array.isArray(borrador.items) && borrador.items.length > 0
        ? borrador.items
        : [
            {
              nombre: 'Suministro de Agua',
              capacidadLitros: this.litrosPedido,
              cantidad: 1,
              precioUnitario: subtotalBase,
              importe: subtotalBase,
            },
          ];

    const fechaEntrega = borrador.fecha || new Date().toISOString().split('T')[0];
    const horarioEntrega = borrador.horario || '09:00 - 11:00';
    const direccionEntrega = borrador.direccion || 'Córdoba, Ver.';
    const metodoPagoTexto =
      this.metodoSeleccionado === 'tarjeta' ? 'Tarjeta' : 'Efectivo contra entrega';

    this.cargando = true;

    this.pedidoService
      .crearPedido({
        usuarioCorreo: usuario.correo,
        fecha: fechaEntrega,
        horario: horarioEntrega,
        direccion: direccionEntrega,
        items,
        metodoPago: metodoPagoTexto,
      })
      .subscribe({
        next: (pedidoCreado) => {
          localStorage.setItem('pipas_ultimo_pedido', JSON.stringify(pedidoCreado));
          localStorage.removeItem('pipas_borrador_pedido');
          localStorage.removeItem('pipas_juarez_borrador');

          this.cargando = false;
          this.router.navigate(['/pedido-confirmado'], { replaceUrl: true });
        },
        error: async (err) => {
          this.cargando = false;
          const msg =
            err?.error?.error ||
            err?.error?.message ||
            'No se pudo guardar el pedido en la base de datos.';
          await this.mostrarAlerta('Error al crear pedido', msg);
        },
      });
  }

  private async mostrarAlerta(header: string, message: string) {
    const alert = await this.alertController.create({
      header,
      message,
      buttons: ['Entendido']
    });
    await alert.present();
  }
}