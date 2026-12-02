import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api } from '../../servicios/api';
import { RespuestaDetalle } from '../../modelos/api';
import { Mapa, PuntoMapa } from '../../componentes/mapa/mapa';
import { textoError } from '../../utilidades/errores';
import { fechaLocal } from '../../utilidades/fechas';

@Component({
  selector: 'app-detalle-envio',
  imports: [RouterLink, Mapa],
  templateUrl: './detalle-envio.html',
  styleUrl: './detalle-envio.scss',
})
export class DetalleEnvio implements OnInit {
  private api = inject(Api);
  private ruta = inject(ActivatedRoute);

  datos = signal<RespuestaDetalle | null>(null);
  cargando = signal(true);
  error = signal('');

  protected etapas = ['Solicitado', 'Asignado', 'En ruta', 'Llegó', 'Entregado'];
  protected fecha = fechaLocal;

  // posición del estado actual dentro de las etapas, -1 si es Incidencia o Cancelado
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

  async ngOnInit() {
    const id = Number(this.ruta.snapshot.paramMap.get('id'));
    try {
      this.datos.set(await this.api.envio(id));
    } catch (e) {
      this.error.set(textoError(e));
    } finally {
      this.cargando.set(false);
    }
  }
}