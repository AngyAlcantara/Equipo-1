import { Component, OnInit } from '@angular/core';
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
  IonFooter,
  IonIcon,
  AlertController
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { home, clipboardOutline, person } from 'ionicons/icons';
import { UsuarioService } from '../../services/usuario';

@Component({
  selector: 'app-solicitar-direccion',
  templateUrl: './solicitar-direccion.page.html',
  styleUrls: ['./solicitar-direccion.page.scss'],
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
    IonFooter,
    IonIcon
  ]
})
export class SolicitarDireccionPage implements OnInit {
  nombreRecibe: string = '';
  telefono: string = '';
  colonia: string = '';
  calle: string = '';
  numero: string = '';
  referencias: string = '';

  // Exige texto real con letras (rechaza entradas de solo números como "1" o "2")
  private readonly nombreRegex = /^(?=.*[a-zA-ZáéíóúÁÉÍÓÚñÑ]{2,})[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]{2,60}$/;
  private readonly telefonoRegex = /^\d{10}$/;
  private readonly coloniaRegex = /^(?=.*[a-zA-ZáéíóúÁÉÍÓÚñÑ]{3,})[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s.,#-]{3,60}$/;
  private readonly calleRegex = /^(?=.*[a-zA-ZáéíóúÁÉÍÓÚñÑ]{3,})[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s.,#/-]{3,80}$/;
  private readonly numeroRegex = /^(S\/N|s\/n|[a-zA-Z0-9\s#/-]{1,15})$/;
  private readonly referenciasRegex = /^(?=.*[a-zA-ZáéíóúÁÉÍÓÚñÑ]{4,})[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s.,#/-]{5,120}$/;

  constructor(
    private router: Router,
    private alertController: AlertController,
    private usuarioService: UsuarioService
  ) {
    addIcons({ home, clipboardOutline, person });
  }

  ngOnInit() {
    const usuario = this.usuarioService.obtenerUsuario();
    if (usuario) {
      this.nombreRecibe = usuario.nombre || '';
      this.telefono = usuario.telefono || '';
    }
  }

  limpiarTelefono(event: any) {
    this.telefono = String(event?.target?.value ?? '').replace(/\D/g, '').slice(0, 10);
  }

  private validarCampos(): string | null {
    const nombre = this.nombreRecibe.trim();
    const tel = this.telefono.trim();
    const col = this.colonia.trim();
    const calle = this.calle.trim();
    const num = this.numero.trim();
    const ref = this.referencias.trim();

    if (!nombre || !tel || !col || !calle || !ref) {
      return 'Por favor completa todos los campos obligatorios marcados con *.';
    }

    if (!this.nombreRegex.test(nombre)) {
      return 'Ingresa un nombre válido (solo letras, mínimo 2 caracteres).';
    }

    if (!this.telefonoRegex.test(tel)) {
      return 'El teléfono debe tener exactamente 10 dígitos numéricos.';
    }

    if (!this.coloniaRegex.test(col)) {
      return 'Ingresa una colonia válida con letras (no puede ser solo números).';
    }

    if (!this.calleRegex.test(calle)) {
      return 'Ingresa una calle válida con nombre real (no puede ser solo números).';
    }

    if (num && !this.numeroRegex.test(num)) {
      return 'El número debe ser válido (ej. 124, 12-B o S/N). Si no tiene número déjalo vacío.';
    }

    if (!this.referenciasRegex.test(ref)) {
      return 'Ingresa una referencia válida con descripción real (ej. Entre calle Hidalgo y Morelos, portón azul). No se aceptan solo números.';
    }

    return null;
  }

  formularioValido(): boolean {
    return this.validarCampos() === null;
  }

  async continuar() {
    const error = this.validarCampos();
    if (error) {
      const alert = await this.alertController.create({
        header: 'Datos no válidos',
        message: error,
        buttons: ['Entendido']
      });
      await alert.present();
      return;
    }

    const coloniaLimpia = this.colonia.trim();
    const calleLimpia = this.calle.trim();
    const numeroRaw = this.numero.trim();
    const referenciasLimpias = this.referencias.trim();

    // Si dejan vacío el número o escriben s/n, se normaliza como "S/N"
    const numeroFormateado = !numeroRaw || /^s\/n$/i.test(numeroRaw)
      ? 'S/N'
      : `#${numeroRaw.replace(/^#/, '')}`;

    const calleNumeroUnificada = `${calleLimpia} ${numeroFormateado}`;
    const direccionUnificada = `${calleNumeroUnificada}, Col. ${coloniaLimpia}`;

    localStorage.setItem('pipas_borrador_pedido', JSON.stringify({
      nombreRecibe: this.nombreRecibe.trim(),
      telefono: this.telefono.trim(),
      colonia: coloniaLimpia,
      calle: calleLimpia,
      numero: numeroFormateado,
      calleNumero: calleNumeroUnificada,
      direccion: direccionUnificada,
      referencias: referenciasLimpias
    }));

    this.router.navigate(['/solicitar-fecha']);
  }
}