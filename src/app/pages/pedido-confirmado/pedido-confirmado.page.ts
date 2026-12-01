import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonFooter,
  IonIcon
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { checkmarkSharp, home, clipboardOutline, person } from 'ionicons/icons';

@Component({
  selector: 'app-pedido-confirmado',
  templateUrl: './pedido-confirmado.page.html',
  styleUrls: ['./pedido-confirmado.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonFooter,
    IonIcon
  ]
})
export class PedidoConfirmadoPage implements OnInit {
  folioPedido: string = 'PJ-001';
  idPedido: any = null;
  ultimoPedido: any = null;

  constructor(private router: Router) {
    addIcons({ checkmarkSharp, home, clipboardOutline, person });
  }

  ngOnInit() {
    this.cargarUltimoPedido();
  }

  ionViewWillEnter() {
    this.cargarUltimoPedido();
  }

  private cargarUltimoPedido() {
    const raw = localStorage.getItem('pipas_ultimo_pedido');
    if (raw) {
      this.ultimoPedido = JSON.parse(raw);
      this.folioPedido = this.ultimoPedido.folio || 'PJ-001';
      this.idPedido = this.ultimoPedido.id ?? null;

      // Sobrescribe el pedido en detalle inmediatamente con el recién creado
      localStorage.setItem('pipas_juarez_pedido_detalle', JSON.stringify(this.ultimoPedido));
    }
  }

  verPedido() {
    if (this.ultimoPedido) {
      localStorage.setItem('pipas_juarez_pedido_detalle', JSON.stringify(this.ultimoPedido));
      if (this.idPedido) {
        this.router.navigate(['/detalle-pedido', this.idPedido]);
      } else {
        this.router.navigateByUrl('/detalle-pedido');
      }
    } else {
      this.router.navigateByUrl('/mis-pedidos');
    }
  }
}