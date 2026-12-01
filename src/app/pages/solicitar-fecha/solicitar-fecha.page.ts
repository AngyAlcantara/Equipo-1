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
  IonButton,
  IonFooter,
  IonIcon,
  IonModal,
  IonDatetime,
  AlertController
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { home, clipboardOutline, person, calendarOutline } from 'ionicons/icons';

@Component({
  selector: 'app-solicitar-fecha',
  templateUrl: './solicitar-fecha.page.html',
  styleUrls: ['./solicitar-fecha.page.scss'],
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
    IonButton,
    IonFooter,
    IonIcon,
    IonModal,
    IonDatetime
  ]
})
export class SolicitarFechaPage {
  fechaEntrega: string = '';
  fechaMinima: string = new Date().toISOString().split('T')[0];

  horarios: string[] = ['08:00 – 12:00', '12:00 – 16:00', '16:00 – 20:00'];
  horarioSeleccionado: string = '08:00 – 12:00';

  constructor(
    private router: Router,
    private alertController: AlertController
  ) {
    addIcons({ home, clipboardOutline, person, calendarOutline });
  }

  seleccionarFecha(event: any) {
    const valor = event.detail.value;
    if (valor) {
      this.fechaEntrega = String(valor).split('T')[0];
    }
  }

  get fechaFormateada(): string {
    if (!this.fechaEntrega) return '';
    const [anio, mes, dia] = this.fechaEntrega.split('-');
    return `${dia} / ${mes} / ${anio}`;
  }

  async continuar() {
    if (!this.fechaEntrega) {
      const alert = await this.alertController.create({
        header: 'Fecha requerida',
        message: 'Por favor selecciona la fecha de entrega.',
        buttons: ['Entendido']
      });
      await alert.present();
      return;
    }

    const borrador = JSON.parse(localStorage.getItem('pipas_borrador_pedido') || '{}');
    borrador.fecha = this.fechaEntrega;
    borrador.horario = this.horarioSeleccionado;
    localStorage.setItem('pipas_borrador_pedido', JSON.stringify(borrador));

    this.router.navigate(['/solicitar-cantidad']);
  }
}