import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api } from '../../servicios/api';
import { Ubicacion } from '../../servicios/ubicacion';
import { Centro, Insumo } from '../../modelos/api';
import { Mapa, PuntoMapa } from '../../componentes/mapa/mapa';
import { textoError } from '../../utilidades/errores';

@Component({
  selector: 'app-solicitar',
  imports: [FormsModule, Mapa],
  templateUrl: './solicitar.html',
  styleUrl: './solicitar.scss',
})
export class Solicitar implements OnInit {
  private api = inject(Api);
  private ubicacion = inject(Ubicacion);
  private router = inject(Router);

  catalogo = signal<Insumo[]>([]);
  centros = signal<Centro[]>([]);
  cantidades = signal<Record<string, number>>({});
  posicion = signal<{ lat: number; lng: number } | null>(null);
  direccion = signal('');

  aviso = signal('');
  buscando = signal(false);
  error = signal('');
  enviando = signal(false);

  // centros en azul y la ubicación de la persona en naranja
  puntos = computed<PuntoMapa[]>(() => {
    const lista: PuntoMapa[] = this.centros().map((c) => ({
      lat: c.latitud, lng: c.longitud, etiqueta: c.nombre, color: '#0b5cab',
    }));
    const p = this.posicion();
    if (p) lista.push({ lat: p.lat, lng: p.lng, etiqueta: 'Tu ubicación', color: '#ff9800' });
    return lista;
  });

  // solo los insumos con cantidad mayor que cero
  items = computed(() =>
    Object.entries(this.cantidades())
      .filter(([, cantidad]) => cantidad > 0)
      .map(([nombre, cantidad]) => ({ nombre, cantidad })),
  );

  async ngOnInit() {
    try {
      const [catalogo, centros] = await Promise.all([this.api.catalogo(), this.api.centros()]);
      this.catalogo.set(catalogo);
      this.centros.set(centros);
    } catch (e) {
      this.error.set(textoError(e));
    }
  }

  // pide permiso al navegador, si falla se explica por qué y se ofrece marcar en el mapa
  async usarMiUbicacion() {
    this.aviso.set('');
    this.buscando.set(true);
    try {
      const c = await this.ubicacion.obtener();
      this.posicion.set({ lat: c.lat, lng: c.lng });
      this.aviso.set(`Ubicación encontrada (precisión aproximada de ${Math.round(c.precision)} m).`);
    } catch (e) {
      this.aviso.set((e as Error).message);
    } finally {
      this.buscando.set(false);
    }
  }

  marcar(p: { lat: number; lng: number }) {
    this.posicion.set(p);
    this.aviso.set('Lugar de entrega marcado en el mapa.');
  }

  cambiarCantidad(nombre: string, valor: number | null) {
    const n = Math.max(0, Math.floor(Number(valor) || 0));
    this.cantidades.update((c) => ({ ...c, [nombre]: n }));
  }

  async enviar() {
    this.error.set('');
    const p = this.posicion();
    if (!p) {
      this.error.set('Indica dónde te entregamos: usa tu ubicación o toca el mapa.');
      return;
    }
    if (this.items().length === 0) {
      this.error.set('Elige al menos un insumo con cantidad mayor que cero.');
      return;
    }
    this.enviando.set(true);
    try {
      const r = await this.api.solicitar({
        latitud: p.lat,
        longitud: p.lng,
        direccion: this.direccion().trim(),
        items: this.items(),
      });
      await this.router.navigate(['/envios', r.id]);
    } catch (e) {
      this.error.set(textoError(e));
    } finally {
      this.enviando.set(false);
    }
  }
}