import {
  AfterViewInit, Component, ElementRef, OnDestroy, effect, input, output, viewChild,
} from '@angular/core';
import * as L from 'leaflet';

export interface PuntoMapa {
  lat: number;
  lng: number;
  etiqueta: string;
  color?: string;
}

@Component({
  selector: 'app-mapa',
  template: `<div #contenedor class="mapa" role="region" [attr.aria-label]="descripcion()"></div>`,
  styleUrl: './mapa.scss',
})
export class Mapa implements AfterViewInit, OnDestroy {
  // Entradas: qué puntos dibujar y si se puede marcar un lugar con un clic
  puntos = input<PuntoMapa[]>([]);
  descripcion = input('Mapa');
  permitirClic = input(false);
  // Salida: avisa al componente padre cuando se toca el mapa
  elegido = output<{ lat: number; lng: number }>();

  private contenedor = viewChild.required<ElementRef<HTMLDivElement>>('contenedor');
  private mapa?: L.Map;
  private capa = L.layerGroup();
  private ultimoTotal = -1;

  constructor() {
    // Cada vez que cambian los puntos, se vuelve a dibujar
    effect(() => {
      this.dibujar(this.puntos());
    });
  }

  ngAfterViewInit() {
    this.mapa = L.map(this.contenedor().nativeElement).setView([19.8175, -97.359], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.mapa);
    this.capa.addTo(this.mapa);

    this.mapa.on('click', (e: L.LeafletMouseEvent) => {
      if (this.permitirClic()) {
        this.elegido.emit({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    });

    this.dibujar(this.puntos());
  }

  private dibujar(puntos: PuntoMapa[]) {
    if (!this.mapa) return;
    this.capa.clearLayers();

    const coordenadas: L.LatLngTuple[] = [];
    for (const p of puntos) {
      L.circleMarker([p.lat, p.lng], {
        radius: 10,
        color: '#000000',
        weight: 2,
        fillColor: p.color ?? '#0b5cab',
        fillOpacity: 0.9,
      })
        .bindTooltip(p.etiqueta)
        .addTo(this.capa);
      coordenadas.push([p.lat, p.lng]);
    }

    // Solo se encuadra cuando cambia la cantidad de puntos para no marear al tocar el mapa
    if (coordenadas.length !== this.ultimoTotal) {
      if (coordenadas.length === 1) {
        this.mapa.setView(coordenadas[0], 15);
      } else if (coordenadas.length > 1) {
        this.mapa.fitBounds(L.latLngBounds(coordenadas), { padding: [30, 30] });
      }
      this.ultimoTotal = coordenadas.length;
    }
  }

  ngOnDestroy() {
    this.mapa?.remove();
  }
}