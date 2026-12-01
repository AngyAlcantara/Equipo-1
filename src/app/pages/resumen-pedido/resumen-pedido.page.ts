import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonButtons, IonBackButton, IonFooter, IonSegment,
  IonSegmentButton, IonIcon, IonLabel
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { home, clipboardOutline, person } from 'ionicons/icons';

@Component({
  selector: 'app-resumen-pedido',
  templateUrl: './resumen-pedido.page.html',
  styleUrls: ['./resumen-pedido.page.scss'],
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonButtons, IonBackButton, IonFooter, IonSegment,
    IonSegmentButton, IonIcon, IonLabel
  ]
})
export class ResumenPedidoPage {
  private router = inject(Router);

  litrosFinales = 5000;
  direccion = '';
  fecha = '';
  horario = '';

  subtotal = 0;
  iva = 0;
  total = 0;

  private readonly TARIFAS: Record<number, number> = {
    5000: 700,
    10000: 1300
  };

  constructor() {
   addIcons({ home, clipboardOutline, person });
  }

  ionViewWillEnter() {
    const raw = localStorage.getItem('pipas_juarez_borrador');
    const borrador = raw ? JSON.parse(raw) : {};

    this.direccion = borrador.direccion || 'Calle 11 Av. 4, Córdoba, Ver.';
    this.fecha = borrador.fecha || '';
    this.horario = borrador.horario || '';

    if (borrador.items?.length > 0 && borrador.items[0].capacidadLitros) {
      this.litrosFinales = Number(borrador.items[0].capacidadLitros);
      this.subtotal = Number(borrador.items[0].importe ?? (this.TARIFAS[this.litrosFinales] ?? this.litrosFinales * 0.14));
    } else if (borrador.cantidadLitros || borrador.litros) {
      this.litrosFinales = Number(borrador.cantidadLitros || borrador.litros);
      this.subtotal = this.TARIFAS[this.litrosFinales] ?? Number((this.litrosFinales * 0.14).toFixed(2));
    } else {
      this.litrosFinales = 5000;
      this.subtotal = 700;
    }

    this.iva = Number((this.subtotal * 0.16).toFixed(2));
    this.total = Number((this.subtotal + this.iva).toFixed(2));
  }

  irAMetodoPago() {
    const raw = localStorage.getItem('pipas_juarez_borrador');
    const borrador = raw ? JSON.parse(raw) : {};

    localStorage.setItem('pipas_juarez_borrador', JSON.stringify({
      ...borrador,
      direccion: this.direccion,
      fecha: this.fecha,
      horario: this.horario,
      items: borrador.items?.length ? borrador.items : [{
        capacidadLitros: this.litrosFinales,
        cantidad: 1,
        precioUnitario: this.subtotal,
        importe: this.subtotal
      }],
      subtotal: this.subtotal,
      iva: this.iva,
      total: this.total
    }));

    this.router.navigate(['/metodo-pago'], {
      state: {
        subtotal: this.subtotal,
        iva: this.iva,
        total: this.total
      }
    });
  }
}