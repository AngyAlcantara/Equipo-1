import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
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
import { UsuarioService } from '../../services/usuario';

@Component({
  selector: 'app-registro',
  templateUrl: './registro.page.html',
  styleUrls: ['./registro.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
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
export class RegistroPage {
  nombre: string = '';
  telefono: string = '';
  correo: string = '';
  password: string = '';
  cargando: boolean = false;

  // Exige formato usuario@dominio.ext (evita textos sueltos o sin extensión como "juan@gmail")
  private readonly emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  constructor(
    private router: Router,
    private alertController: AlertController,
    private usuarioService: UsuarioService
  ) {}

  async crearCuenta() {
    const nombreLimpio = this.nombre.trim();
    const telefonoLimpio = this.telefono.trim();
    const correoLimpio = this.correo.trim().toLowerCase();
    const passwordLimpia = this.password.trim();

    if (!nombreLimpio || !telefonoLimpio || !correoLimpio || !passwordLimpia) {
      await this.mostrarAlerta(
        'Datos incompletos',
        'Por favor, llena todos los campos (Nombre, Teléfono, Correo y Contraseña) para crear tu cuenta.'
      );
      return;
    }

    if (!this.emailRegex.test(correoLimpio)) {
      await this.mostrarAlerta(
        'Correo electrónico inválido',
        'Por favor, ingresa un correo electrónico válido (ejemplo: usuario@dominio.com).'
      );
      return;
    }

    if (passwordLimpia.length < 6) {
      await this.mostrarAlerta(
        'Contraseña muy corta',
        'Por seguridad, tu contraseña debe tener al menos 6 caracteres.'
      );
      return;
    }

    this.cargando = true;
    const resultado = await this.usuarioService.registrarUsuario(
      nombreLimpio,
      telefonoLimpio,
      correoLimpio,
      passwordLimpia
    );
    this.cargando = false;

    if (!resultado.ok) {
      await this.mostrarAlerta('No se pudo crear la cuenta', resultado.mensaje);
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