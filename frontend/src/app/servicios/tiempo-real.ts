import { Injectable, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';

export type EstadoConexion = 'desconectado' | 'conectando' | 'conectado' | 'reconectando';

export interface EventoVivo {
  nombre: string;
  datos: unknown;
  hora: Date;
}

// los eventos que emite el servidor por el hub /hub/envios
const EVENTOS = [
  'envio_nuevo',
  'envio_asignado',
  'posicion_actualizada',
  'repartidor_llego',
  'envio_entregado',
  'mensaje_prueba',
];

@Injectable({ providedIn: 'root' })
export class TiempoReal {
  estado = signal<EstadoConexion>('desconectado');
  ultimoEvento = signal<EventoVivo | null>(null);
  intentos = signal(0);

  private conexion?: signalR.HubConnection;

  async iniciar() {
    if (this.conexion) return; // ya existe, se comparte entre todas las vistas

    this.conexion = new signalR.HubConnectionBuilder()
      // forzamos WebSocket en producción es wss:// porque la página va por https
      .withUrl('/hub/envios', {
        skipNegotiation: true,
        transport: signalR.HttpTransportType.WebSockets,
      })
      // Si se cae, reintenta a los 0, 2, 5, 10 y 20 segundos
      .withAutomaticReconnect([0, 2000, 5000, 10000, 20000])
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    // message, llega un evento del servidor
    for (const nombre of EVENTOS) {
      this.conexion.on(nombre, (datos) => {
        this.ultimoEvento.set({ nombre, datos, hora: new Date() });
      });
    }

    // error, se perdió la conexión y se está reintentando
    this.conexion.onreconnecting((error) => {
      console.warn('Conexión perdida, reintentando…', error);
      this.estado.set('reconectando');
    });

    // open otra vez, se recuperó la conexión
    this.conexion.onreconnected(() => {
      this.estado.set('conectado');
      this.intentos.set(0);
    });

    // close, se agotaron los reintentos automáticos; seguimos intentando cada 5 segundos
    this.conexion.onclose(() => {
      this.estado.set('desconectado');
      setTimeout(() => this.conectar(), 5000);
    });

    await this.conectar();
  }

  private async conectar() {
    const c = this.conexion;
    if (!c || c.state !== signalR.HubConnectionState.Disconnected) return;

    this.estado.set('conectando');
    try {
      await c.start(); // open, el WebSocket quedó abierto
      this.estado.set('conectado');
      this.intentos.set(0);
    } catch (error) {
      // error al abrir, reintenta con espera creciente
      console.error('No se pudo abrir la conexión en tiempo real', error);
      this.estado.set('desconectado');
      this.intentos.update((n) => n + 1);
      setTimeout(() => this.conectar(), Math.min(30000, 3000 * this.intentos()));
    }
  }
}