import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonInput,
  IonButton,
  IonFooter,
  IonIcon,
  AlertController, IonText } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  chevronBackOutline,
  homeOutline,
  clipboardOutline,
  person
} from 'ionicons/icons';
import { UsuarioService, UsuarioSesion } from '../../services/usuario';

@Component({
  selector: 'app-datos-personales',
  standalone: true,
  imports: [IonText, 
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
    IonFooter,
    IonIcon
  ],
  templateUrl: './datos-personales.page.html',
  styleUrls: ['./datos-personales.page.scss']
})
export class DatosPersonalesPage implements OnInit {
  private usuarioService = inject(UsuarioService);
  private alertCtrl = inject(AlertController);

  usuarioActual!: UsuarioSesion;
  nombre = '';
  telefono = '';
  correo = '';

  constructor() {
    addIcons({
      chevronBackOutline,
      homeOutline,
      clipboardOutline,
      person
    });
  }

  ngOnInit() {
    this.usuarioActual = this.usuarioService.obtenerUsuario();
    this.nombre = this.usuarioActual.nombre || '';
    this.telefono = this.usuarioActual.telefono || '';
    this.correo = this.usuarioActual.correo || this.usuarioActual.email || '';
  }

  async guardarCambios() {
    if (!this.nombre.trim()) {
      const alert = await this.alertCtrl.create({
        header: 'Campo requerido',
        message: 'Por favor ingresa tu nombre completo.',
        buttons: ['Aceptar']
      });
      await alert.present();
      return;
    }

    const actualizado: UsuarioSesion = {
      ...this.usuarioActual,
      nombre: this.nombre.trim(),
      telefono: this.telefono.trim(),
      correo: this.correo.trim().toLowerCase(),
      email: this.correo.trim().toLowerCase()
    };

    this.usuarioService.guardarUsuario(actualizado);

    const alert = await this.alertCtrl.create({
      header: 'Datos actualizados',
      message: 'Tu información personal se guardó correctamente.',
      buttons: ['Aceptar']
    });
    await alert.present();
  }
}