import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../../servicios/api';
import { Insumo } from '../../modelos/api';
import { textoError } from '../../utilidades/errores';

@Component({
  selector: 'app-catalogo',
  imports: [FormsModule],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.scss',
})
export class Catalogo implements OnInit {
  private api = inject(Api);

  insumos = signal<Insumo[]>([]);
  busqueda = signal('');
  cargando = signal(true);
  error = signal('');

  // Se recalcula sola cuando cambia la lista o lo que se escribe en el buscador
  filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    return this.insumos().filter((i) => i.nombre.toLowerCase().includes(q));
  });

  async ngOnInit() {
    try {
      this.insumos.set(await this.api.catalogo());
    } catch (e) {
      this.error.set(textoError(e));
    } finally {
      this.cargando.set(false);
    }
  }
}