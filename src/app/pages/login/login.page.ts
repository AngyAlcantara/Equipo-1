import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonInput,
  IonButton,
  IonSpinner,
  AlertController
} from '@ionic/angular';
import { UsuarioService } from '../../services/usuario';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonInput,
    IonButton,
    IonSpinner
  ]
})
export class LoginPage {
  usuario: string = '';
  password: string = '';
  cargando: boolean = false;

  constructor(
    private router: Router,
    private alertController: AlertController,
    private usuarioService: UsuarioService
  ) {}

  async iniciarSesion() {
    const identificador = this.usuario.trim();
    const pass = this.password.trim();

    if (!identificador || !pass) {
      await this.mostrarAlerta(
        'Datos incompletos',
        'Por favor, llena tu correo/teléfono y tu contraseña para iniciar sesión.'
      );
      return;
    }

    this.cargando = true;
    const resultado = await this.usuarioService.iniciarSesion(identificador, pass);
    this.cargando = false;

    if (!resultado.ok) {
      await this.mostrarAlerta('No se pudo iniciar sesión', resultado.mensaje);
      return;
    }

    this.password = '';
    this.router.navigate(['/inicio'], { replaceUrl: true });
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