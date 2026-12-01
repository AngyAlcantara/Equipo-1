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
  AlertController
} from '@ionic/angular';

@Component({
  selector: 'app-recuperar-password',
  templateUrl: './recuperar-password.page.html',
  styleUrls: ['./recuperar-password.page.scss'],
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
    IonSpinner
  ]
})
export class RecuperarPasswordPage {
  identificador: string = '';
  cargando: boolean = false;

  constructor(
    private router: Router,
    private alertController: AlertController
  ) {}

  async enviarCodigo() {
    if (!this.identificador.trim()) {
      const alert = await this.alertController.create({
        header: 'Dato requerido',
        message: 'Ingresa tu correo o teléfono registrado.',
        buttons: ['Entendido']
      });
      await alert.present();
      return;
    }

    this.cargando = true;
    setTimeout(async () => {
      this.cargando = false;
      const alert = await this.alertController.create({
        header: 'Código enviado',
        message: `Hemos enviado un código de recuperación a ${this.identificador.trim()}.`,
        buttons: [
          {
            text: 'Continuar',
            handler: () => this.router.navigate(['/login'])
          }
        ]
      });
      await alert.present();
    }, 600);
  }
}