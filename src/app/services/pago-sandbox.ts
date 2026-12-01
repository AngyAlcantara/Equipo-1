import { Injectable } from '@angular/core';

export type EstadoPago = 'idle' | 'pendiente' | 'exito' | 'fallo';

export interface DatosTarjetaSandbox {
  titular: string;
  numeroTarjeta: string;
  expiracion: string;
  cvv: string;
}

export interface RespuestaPagoSandbox {
  estado: 'exito' | 'fallo';
  folioRecibo?: string;
  autorizacion?: string;
  mensaje: string;
  fechaOperacion: string;
}

@Injectable({
  providedIn: 'root'
})
export class PagoSandboxService {

  procesarPago(
    monto: number,
    metodoPago: string,
    tarjeta?: DatosTarjetaSandbox
  ): Promise<RespuestaPagoSandbox> {
    return new Promise((resolve) => {
      // Simula latencia de API externa (2 segundos en estado 'pendiente')
      setTimeout(() => {
        const fechaOperacion = new Date().toISOString();

        // Caso 1: Pago contra entrega (no requiere tarjeta)
        if (metodoPago === 'Efectivo') {
          resolve({
            estado: 'exito',
            folioRecibo: this.generarFolio('EFEC'),
            autorizacion: 'CONTRA-ENTREGA',
            mensaje: 'Pedido registrado para pago en efectivo al recibir.',
            fechaOperacion
          });
          return;
        }

        // Caso 2: Pago con Tarjeta Sandbox (Stripe / Mercado Pago Test)
        const numero = (tarjeta?.numeroTarjeta || '').replace(/\s+/g, '');
        const titular = (tarjeta?.titular || '').trim();
        const expiracion = (tarjeta?.expiracion || '').trim();
        const cvv = (tarjeta?.cvv || '').trim();

        if (!titular || numero.length !== 16 || expiracion.length < 4 || cvv.length < 3) {
          resolve({
            estado: 'fallo',
            mensaje: 'Datos de tarjeta incompletos. Verifica los 16 dígitos, fecha y CVV.',
            fechaOperacion
          });
          return;
        }

        // Tarjeta de prueba terminada en 0000 -> Simula rechazo bancario ('fallo')
        if (numero.endsWith('0000')) {
          resolve({
            estado: 'fallo',
            mensaje: 'Tarjeta declinada: Fondos insuficientes (Código Sandbox 51).',
            fechaOperacion
          });
          return;
        }

        // Tarjeta de prueba válida -> Simula aprobación ('exito')
        resolve({
          estado: 'exito',
          folioRecibo: this.generarFolio('SBX'),
          autorizacion: 'AUTH-' + Math.floor(100000 + Math.random() * 900000),
          mensaje: `Cargo aprobado por $${monto.toFixed(2)} MXN.`,
          fechaOperacion
        });
      }, 2000);
    });
  }

  private generarFolio(prefijo: string): string {
    const tiempo = Date.now().toString().slice(-6);
    const aleatorio = Math.floor(100 + Math.random() * 900);
    return `REC-${prefijo}-${tiempo}-${aleatorio}`;
  }
}