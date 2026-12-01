import { Component } from '@angular/core';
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

@Component({
  selector: 'app-solicitar-cantidad',
  templateUrl: './solicitar-cantidad.page.html',
  styleUrls: ['./solicitar-cantidad.page.scss'],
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
export class SolicitarCantidadPage {
  readonly MINIMO_LITROS = 100;

  opcionSeleccionada: '5000' | '10000' | 'otra' = '5000';
  otraCantidad: number | null = null;
  cargando: boolean = false;

  constructor(
    private router: Router,
    private alertController: AlertController
  ) {
    addIcons({ home, clipboardOutline, person });
  }

  seleccionarOpcion(opcion: '5000' | '10000' | 'otra') {
    this.opcionSeleccionada = opcion;
  }

  evitarSignos(event: KeyboardEvent) {
    // Bloquea signos negativos, positivos, decimales y notación científica
    if (['-', '+', 'e', 'E', '.', ','].includes(event.key)) {
      event.preventDefault();
    }
  }

  limpiarCantidad(event: any) {
    const soloDigitos = String(event?.target?.value ?? '').replace(/[^0-9]/g, '');
    this.otraCantidad = soloDigitos ? Number(soloDigitos) : null;
  }

  get litrosFinales(): number {
    if (this.opcionSeleccionada === '5000') return 5000;
    if (this.opcionSeleccionada === '10000') return 10000;
    const valor = Math.floor(Number(this.otraCantidad) || 0);
    return valor > 0 ? valor : 0;
  }

  get cantidadValida(): boolean {
    return this.litrosFinales >= this.MINIMO_LITROS;
  }

  get textoResumen(): string {
    const borrador = JSON.parse(localStorage.getItem('pipas_borrador_pedido') || '{}');
    const litrosTxt = this.litrosFinales >= this.MINIMO_LITROS
      ? `${this.litrosFinales.toLocaleString('es-MX')} litros`
      : 'Mínimo 100 litros';
    const fechaTxt = borrador.fecha ? borrador.fecha : 'Fecha';
    const dirTxt = borrador.direccion ? borrador.direccion : 'dirección seleccionada';
    return `${litrosTxt} · ${fechaTxt} · ${dirTxt}`;
  }

  async confirmarPedido() {
    if (this.litrosFinales < this.MINIMO_LITROS) {
      const alert = await this.alertController.create({
        header: 'Cantidad no válida',
        message: 'El pedido mínimo es de 100 litros. No se permiten números negativos ni cantidades menores.',
        buttons: ['Entendido']
      });
      await alert.present();
      return;
    }

    const borrador = JSON.parse(localStorage.getItem('pipas_borrador_pedido') || '{}');
    borrador.litros = this.litrosFinales;
    localStorage.setItem('pipas_borrador_pedido', JSON.stringify(borrador));

    this.router.navigate(['/metodo-pago']);
  }
}