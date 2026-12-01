import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonSpinner,
  IonFooter,
  IonIcon
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  chevronBackOutline,
  homeOutline,
  clipboardOutline,
  personOutline
} from 'ionicons/icons';
import { PedidoService } from '../../services/pedido';
import { Pedido } from '../../models/pedido.model';

@Component({
  selector: 'app-detalle-pedido',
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
    IonSpinner,
    IonFooter,
    IonIcon
  ],
  templateUrl: './detalle-pedido.page.html',
  styleUrls: ['./detalle-pedido.page.scss']
})
export class DetallePedidoPage implements OnInit {
  private route = inject(ActivatedRoute);
  private pedidoService = inject(PedidoService);

  pedido = signal<any | null>(null);
  cargando = signal<boolean>(true);

  readonly pasosSeguimiento = [
    { key: 'recibido', label: 'Pedido recibido' },
    { key: 'preparacion', label: 'En preparación' },
    { key: 'camino', label: 'En camino' },
    { key: 'entregado', label: 'Entregado' }
  ];

  // Extrae los litros sin importar cómo vengan guardados en PostgreSQL o localStorage
  litrosFormateados = computed(() => {
    const p = this.pedido();
    if (!p) return '10,000 litros';

    // 1. Revisar campos directos en la raíz del pedido
    const directo = p.cantidad_litros ?? p.capacidadLitros ?? p.litros ?? p.capacidad;
    if (directo !== undefined && directo !== null && directo !== '') {
      const num = Number(String(directo).replace(/[^0-9.]/g, ''));
      if (!isNaN(num) && num > 0) {
        return `${num.toLocaleString()} litros`;
      }
      if (String(directo).toLowerCase().includes('litro')) {
        return String(directo);
      }
    }

    // 2. Revisar dentro de items[]
    if (Array.isArray(p.items) && p.items.length > 0) {
      const suma = p.items.reduce((acc: number, item: any) => {
        const val = item.capacidadLitros ?? item.cantidad_litros ?? item.capacidad ?? item.cantidad ?? 0;
        const num = Number(String(val).replace(/[^0-9.]/g, ''));
        return acc + (isNaN(num) ? 0 : num);
      }, 0);

      if (suma > 0) {
        return `${suma.toLocaleString()} litros`;
      }
    }

    return '10,000 litros';
  });

  indicePasoActual = computed(() => {
    const estado = (this.pedido()?.estado || '').toLowerCase();
    if (estado === 'entregado' || estado === 'completado') return 3;
    if (estado === 'en_camino' || estado === 'en proceso') return 2;
    if (estado === 'pendiente' || estado === 'programado') return 1;
    return 0;
  });

  estadoTexto = computed(() => {
    const estado = (this.pedido()?.estado || '').toLowerCase();
    if (estado === 'en_camino' || estado === 'en proceso') return 'EN PROCESO';
    if (estado === 'entregado' || estado === 'completado') return 'ENTREGADO';
    if (estado === 'cancelado') return 'CANCELADO';
    return 'PENDIENTE';
  });

  constructor() {
    addIcons({
      chevronBackOutline,
      homeOutline,
      clipboardOutline,
      personOutline
    });
  }

  ngOnInit() {
    const raw = localStorage.getItem('pipas_juarez_pedido_detalle');
    if (raw) {
      this.pedido.set(JSON.parse(raw));
      this.cargando.set(false);
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      const local = this.pedidoService.obtenerPorId(id);
      if (local) {
        this.pedido.set(local);
        this.cargando.set(false);
      } else {
        this.pedidoService.cargarPedidosDesdeApi().subscribe({
          next: (lista) => {
            const encontrado = lista.find((p) => String(p.id) === String(id)) || null;
            this.pedido.set(encontrado);
            this.cargando.set(false);
          },
          error: () => this.cargando.set(false)
        });
      }
    } else {
      this.cargando.set(false);
    }
  }
}