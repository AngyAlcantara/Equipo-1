import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonIcon,
  IonFooter, IonText, IonList } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  person,
  personOutline,
  locateOutline,
  keypadOutline,
  returnUpBackOutline,
  chevronForwardOutline,
  homeOutline,
  clipboardOutline
} from 'ionicons/icons';
import { UsuarioService } from '../../services/usuario';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [IonList, IonText, 
    CommonModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonIcon,
    IonFooter
  ],
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss']
})
export class PerfilPage implements OnInit {
  private router = inject(Router);
  private usuarioService = inject(UsuarioService);

  nombreUsuario = 'Usuario';

  constructor() {
    addIcons({
      person,
      personOutline,
      locateOutline,
      keypadOutline,
      returnUpBackOutline,
      chevronForwardOutline,
      homeOutline,
      clipboardOutline
    });
  }

  ngOnInit() {
    this.cargarDatos();
  }

  ionViewWillEnter() {
    this.cargarDatos();
  }

  cargarDatos() {
    const user = this.usuarioService.obtenerUsuario();
    if (user?.nombre) {
      this.nombreUsuario = user.nombre.trim();
    }
  }

  navegar(ruta: string) {
    this.router.navigateByUrl(ruta);
  }

  cerrarSesion() {
    this.usuarioService.cerrarSesion();
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}