import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonInput,
  IonButton,
  IonSpinner,
  IonFooter,
  IonIcon,
  AlertController, IonCard, IonCardContent } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  chevronBackOutline,
  homeOutline,
  clipboardOutline,
  person
} from 'ionicons/icons';
import { UsuarioService } from '../../services/usuario';

@Component({
  selector: 'app-cambiar-password',
  standalone: true,
  imports: [IonCardContent, IonCard, 
    CommonModule,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonInput,
    IonButton,
    IonSpinner,
    IonFooter,
    IonIcon
  ],
  templateUrl: './cambiar-password.page.html',
  styleUrls: ['./cambiar-password.page.scss']
})
export class CambiarPasswordPage {
  private usuarioService = inject(UsuarioService);
  private alertCtrl = inject(AlertController);
  private router = inject(Router);

  passwordActual = '';
  passwordNueva = '';
  confirmarPassword = '';
  guardando = false;

  constructor() {
    addIcons({
      chevronBackOutline,
      homeOutline,
      clipboardOutline,
      person
    });
  }

  async actualizar() {
    if (!this.passwordActual || !this.passwordNueva || !this.confirmarPassword) {
      await this.mostrarAlerta('Campos incompletos', 'Completa todos los campos para continuar.');
      return;
    }

    if (this.passwordNueva.length < 6) {
      await this.mostrarAlerta('Contraseña corta', 'La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (this.passwordNueva !== this.confirmarPassword) {
      await this.mostrarAlerta('No coinciden', 'La nueva contraseña y su confirmación no coinciden.');
      return;
    }

    const usuario = this.usuarioService.obtenerUsuario();
    const correo = usuario.correo || usuario.email;

    if (!correo) {
      await this.mostrarAlerta('Error de sesión', 'No se encontró el correo del usuario en sesión.');
      return;
    }

    this.guardando = true;
    const resp = await this.usuarioService.actualizarPassword(
      correo,
      this.passwordActual,
      this.passwordNueva
    );
    this.guardando = false;

    await this.mostrarAlerta(resp.ok ? 'Listo' : 'Error', resp.mensaje);

    if (resp.ok) {
      this.passwordActual = '';
      this.passwordNueva = '';
      this.confirmarPassword = '';
      this.router.navigateByUrl('/perfil');
    }
  }

  private async mostrarAlerta(header: string, message: string) {
    const alert = await this.alertCtrl.create({
      header,
      message,
      buttons: ['Aceptar']
    });
    await alert.present();
  }
}