import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Api } from '../../servicios/api';
import { Conteo } from '../../modelos/api';
import { Grafica } from '../../componentes/grafica/grafica';
import { textoError } from '../../utilidades/errores';

function separar(c: Conteo[]) {
  return { etiquetas: c.map((x) => x.etiqueta), valores: c.map((x) => x.total) };
}

@Component({
  selector: 'app-estadisticas',
  imports: [Grafica],
  templateUrl: './estadisticas.html',
  styleUrl: './estadisticas.scss',
})
export class Estadisticas implements OnInit {
  private api = inject(Api);

  porEstado = signal<Conteo[]>([]);
  porCategoria = signal<Conteo[]>([]);
  porCentro = signal<Conteo[]>([]);
  cargando = signal(true);
  error = signal('');

  // se calculan una sola vez por cambio de datos así la gráfica no se redibuja de má
  estado = computed(() => separar(this.porEstado()));
  categoria = computed(() => separar(this.porCategoria()));
  centro = computed(() => separar(this.porCentro()));

  async ngOnInit() {
    try {
      // las tres consultas se hacen al mismo tiempo
      const [e, ca, ce] = await Promise.all([
        this.api.estadoEnvios(),
        this.api.categoriaEnvios(),
        this.api.centroEnvios(),
      ]);
      this.porEstado.set(e);
      this.porCategoria.set(ca);
      this.porCentro.set(ce);
    } catch (err) {
      this.error.set(textoError(err));
    } finally {
      this.cargando.set(false);
    }
  }
}