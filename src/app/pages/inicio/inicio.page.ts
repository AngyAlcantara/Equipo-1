import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonFooter,
  IonIcon
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { home, clipboardOutline, person } from 'ionicons/icons';
import { UsuarioService } from '../../services/usuario';
import { PedidoService } from '../../services/pedido';
import { Pedido } from '../../models/pedido.model';

@Component({
  selector: 'app-inicio',
  templateUrl: './inicio.page.html',
  styleUrls: ['./inicio.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonFooter,
    IonIcon
  ]
})
export class InicioPage implements OnInit {
  nombreUsuario: string = 'Usuario';
  pedidoActual: Pedido | null = null;

  constructor(
    private usuarioService: UsuarioService,
    private pedidoService: PedidoService
  ) {
    addIcons({ home, clipboardOutline, person });
  }

  ngOnInit() {
    this.cargarDatos();
  }

  ionViewWillEnter() {
    this.cargarDatos();
  }

  private cargarDatos() {
    const usuario = this.usuarioService.obtenerUsuario();
    if (usuario && usuario.nombre) {
      this.nombreUsuario = usuario.nombre.trim();
    } else {
      this.nombreUsuario = 'Usuario';
    }

    const correo = (usuario.correo || usuario.email || '').trim().toLowerCase();
    const pedidosUsuario = correo
      ? this.pedidoService.obtenerTodos(correo)
      : this.pedidoService.obtenerTodos();

    if (pedidosUsuario.length === 0) {
      this.pedidoActual = null;
      return;
    }

  const enCurso = pedidosUsuario.find((p) => {
      const estado = (p.estado || '').toLowerCase();
      return estado !== 'entregado' && estado !== 'cancelado';
    });

    this.pedidoActual = enCurso || pedidosUsuario[0];
  }
}