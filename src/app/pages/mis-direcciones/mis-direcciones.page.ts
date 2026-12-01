import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonButton,
  IonFooter,
  IonIcon,
  AlertController
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  chevronBackOutline,
  homeOutline,
  clipboardOutline,
  person
} from 'ionicons/icons';
import { UsuarioService } from '../../services/usuario';

export interface DireccionGuardada {
  id: string;
  alias: string;
  detalle: string;
}

@Component({
  selector: 'app-mis-direcciones',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonButton,
    IonFooter,
    IonIcon
  ],
  templateUrl: './mis-direcciones.page.html',
  styleUrls: ['./mis-direcciones.page.scss']
})
export class MisDireccionesPage implements OnInit {
  private alertCtrl = inject(AlertController);
  private usuarioService = inject(UsuarioService);
  private readonly STORAGE_PREFIX = 'pipas_juarez_direcciones';

  private readonly aliasRegex = /^(?=.*[a-zA-ZáéíóúÁÉÍÓÚñÑ]{2,})[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s.,#-]{2,30}$/;
  private readonly calleColoniaRegex = /^(?=.*[a-zA-ZáéíóúÁÉÍÓÚñÑ]{5,})[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s.,#/-]{6,100}$/;
  private readonly numeroRegex = /^[a-zA-Z0-9\s#/-]{1,15}$/;

  direcciones: DireccionGuardada[] = [];

  constructor() {
    addIcons({
      chevronBackOutline,
      homeOutline,
      clipboardOutline,
      person
    });
  }

  ngOnInit() {
    this.cargarDirecciones();
  }

  private obtenerStorageKey(): string {
    const usuario = this.usuarioService.obtenerUsuario();
    const correo = (usuario.correo || usuario.email || '').trim().toLowerCase();
    return correo ? `${this.STORAGE_PREFIX}_${correo}` : this.STORAGE_PREFIX;
  }

  cargarDirecciones() {
    const key = this.obtenerStorageKey();
    const raw = localStorage.getItem(key);

    if (raw) {
      try {
        this.direcciones = JSON.parse(raw);
        return;
      } catch {
        this.direcciones = [];
      }
    }

    // Si es usuario nuevo sin lista propia, toma la dirección del perfil si existe
    const usuario = this.usuarioService.obtenerUsuario();
    if (usuario.direccion && usuario.direccion.trim()) {
      this.direcciones = [
        {
          id: Date.now().toString(),
          alias: 'Casa',
          detalle: usuario.direccion.trim()
        }
      ];
      this.guardarLocal();
    } else {
      this.direcciones = [];
    }
  }

  private guardarLocal() {
    const key = this.obtenerStorageKey();
    localStorage.setItem(key, JSON.stringify(this.direcciones));

    // Sincroniza la dirección principal con la sesión del usuario en localStorage
    const usuario = this.usuarioService.obtenerUsuario();
    if (usuario.correo || usuario.email) {
      this.usuarioService.guardarUsuario({
        ...usuario,
        direccion: this.direcciones.length > 0 ? this.direcciones[0].detalle : ''
      });
    }
  }

  private validarEntrada(aliasRaw: string, calleColoniaRaw: string, numeroRaw: string): string | null {
    const alias = (aliasRaw || '').trim();
    const calleColonia = (calleColoniaRaw || '').trim();
    const numero = (numeroRaw || '').trim();

    if (!calleColonia) {
      return 'Por favor ingresa la calle y colonia.';
    }

    if (alias && !this.aliasRegex.test(alias)) {
      return 'El nombre de la ubicación debe contener letras (ej. Casa, Trabajo) y no solo números.';
    }

    if (!this.calleColoniaRegex.test(calleColonia)) {
      return 'Ingresa una calle y colonia válidas con texto real (ej. Av. Juárez, Col. Centro).';
    }

    if (numero && !this.numeroRegex.test(numero)) {
      return 'El número ingresado contiene caracteres no válidos (usa por ejemplo: 124, 12-B o déjalo vacío si es S/N).';
    }

    return null;
  }

  private async mostrarAlertaError(mensaje: string) {
    const errorAlert = await this.alertCtrl.create({
      header: 'Dirección no válida',
      message: mensaje,
      buttons: ['Entendido']
    });
    await errorAlert.present();
  }

  async agregarDireccion() {
    const alert = await this.alertCtrl.create({
      header: 'Nueva dirección',
      inputs: [
        {
          name: 'alias',
          type: 'text',
          placeholder: 'Nombre (Ej: Casa, Trabajo)'
        },
        {
          name: 'calleColonia',
          type: 'text',
          placeholder: 'Calle y colonia (Obligatorio)'
        },
        {
          name: 'numero',
          type: 'text',
          placeholder: 'Número (Opcional - dejar vacío si es S/N)'
        }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (data) => {
            const aliasLimpio = (data.alias || '').trim();
            const calleColoniaLimpia = (data.calleColonia || '').trim();
            const numeroLimpio = (data.numero || '').trim();

            const error = this.validarEntrada(aliasLimpio, calleColoniaLimpia, numeroLimpio);
            if (error) {
              this.mostrarAlertaError(error);
              return false;
            }

            const sufijoNumero = numeroLimpio ? `#${numeroLimpio.replace(/^#/, '')}` : 'S/N';
            const detalleFinal = `${calleColoniaLimpia}, ${sufijoNumero}`;

            this.direcciones.push({
              id: Date.now().toString(),
              alias: aliasLimpio || 'Domicilio',
              detalle: detalleFinal
            });
            this.guardarLocal();
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  async eliminarDireccion(dir: DireccionGuardada) {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar dirección',
      message: `¿Deseas eliminar "${dir.alias}"?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.direcciones = this.direcciones.filter((d) => d.id !== dir.id);
            this.guardarLocal();
          }
        }
      ]
    });
    await alert.present();
  }
}