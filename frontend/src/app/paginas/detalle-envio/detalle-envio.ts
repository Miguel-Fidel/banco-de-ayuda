import { Component, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api } from '../../servicios/api';
import { TiempoReal } from '../../servicios/tiempo-real';
import { RespuestaDetalle } from '../../modelos/api';
import { Mapa, PuntoMapa } from '../../componentes/mapa/mapa';
import { EstadoConexion } from '../../componentes/estado-conexion/estado-conexion';
import { textoError } from '../../utilidades/errores';
import { fechaLocal } from '../../utilidades/fechas';

@Component({
  selector: 'app-detalle-envio',
  imports: [RouterLink, Mapa, EstadoConexion],
  templateUrl: './detalle-envio.html',
  styleUrl: './detalle-envio.scss',
})
export class DetalleEnvio implements OnInit {
  private api = inject(Api);
  private ruta = inject(ActivatedRoute);
  private tiempoReal = inject(TiempoReal);

  private id = 0;
  private desde = Date.now();

  datos = signal<RespuestaDetalle | null>(null);
  cargando = signal(true);
  error = signal('');

  protected etapas = ['Solicitado', 'Asignado', 'En ruta', 'Llegó', 'Entregado'];
  protected fecha = fechaLocal;

  indice = computed(() => this.etapas.indexOf(this.datos()?.envio.estado ?? ''));

  puntos = computed<PuntoMapa[]>(() => {
    const d = this.datos();
    if (!d) return [];
    const lista: PuntoMapa[] = [];
    if (d.envio.centroLat !== null && d.envio.centroLng !== null) {
      lista.push({ lat: d.envio.centroLat, lng: d.envio.centroLng, etiqueta: 'Centro de acopio', color: '#0b5cab' });
    }
    if (d.envio.destinoLat !== null && d.envio.destinoLng !== null) {
      lista.push({ lat: d.envio.destinoLat, lng: d.envio.destinoLng, etiqueta: 'Lugar de entrega', color: '#ff9800' });
    }
    const ultimo = d.trayectoria.at(-1);
    if (ultimo) {
      lista.push({ lat: ultimo.latitud, lng: ultimo.longitud, etiqueta: 'Repartidor', color: '#2e7d32' });
    }
    return lista;
  });

  constructor() {
    // si llega un evento de este envío, se vuelve a pedir el detalle
    effect(() => {
      const ev = this.tiempoReal.ultimoEvento();
      if (!ev || ev.hora.getTime() < this.desde) return;
      untracked(() => {
        const d = ev.datos as { id?: number } | null;
        if (d?.id === this.id) void this.cargar();
      });
    });
  }

  async ngOnInit() {
    this.id = Number(this.ruta.snapshot.paramMap.get('id'));
    await this.cargar();
    await this.tiempoReal.iniciar();
  }

  private async cargar() {
    try {
      this.datos.set(await this.api.envio(this.id));
    } catch (e) {
      this.error.set(textoError(e));
    } finally {
      this.cargando.set(false);
    }
  }
}