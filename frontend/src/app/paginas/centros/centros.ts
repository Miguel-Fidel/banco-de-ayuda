import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Api } from '../../servicios/api';
import { Centro, Insumo } from '../../modelos/api';
import { Mapa, PuntoMapa } from '../../componentes/mapa/mapa';
import { textoError } from '../../utilidades/errores';

@Component({
  selector: 'app-centros',
  imports: [Mapa],
  templateUrl: './centros.html',
  styleUrl: './centros.scss',
})
export class Centros implements OnInit {
  private api = inject(Api);

  centros = signal<Centro[]>([]);
  elegido = signal<Centro | null>(null);
  insumos = signal<Insumo[]>([]);
  cargando = signal(true);
  error = signal('');

  // El centro elegido se pinta en naranja y los demás en azul
  puntos = computed<PuntoMapa[]>(() =>
    this.centros().map((c) => ({
      lat: c.latitud,
      lng: c.longitud,
      etiqueta: c.nombre,
      color: c.id === this.elegido()?.id ? '#ff9800' : '#0b5cab',
    })),
  );

  async ngOnInit() {
    try {
      this.centros.set(await this.api.centros());
    } catch (e) {
      this.error.set(textoError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  async ver(c: Centro) {
    this.elegido.set(c);
    this.error.set('');
    try {
      this.insumos.set(await this.api.insumosDeCentro(c.id));
    } catch (e) {
      this.error.set(textoError(e));
    }
  }
}