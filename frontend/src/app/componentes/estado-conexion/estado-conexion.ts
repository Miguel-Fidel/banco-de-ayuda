import { Component, computed, inject } from '@angular/core';
import { TiempoReal } from '../../servicios/tiempo-real';

@Component({
  selector: 'app-estado-conexion',
  template: `
    <p class="conexion" [attr.data-estado]="tr.estado()" role="status">
      <span class="punto" aria-hidden="true"></span>
      Tiempo real: {{ texto() }}
    </p>
  `,
  styleUrl: './estado-conexion.scss',
})
export class EstadoConexion {
  protected tr = inject(TiempoReal);

  texto = computed(() => {
    switch (this.tr.estado()) {
      case 'conectado': return 'conectado';
      case 'conectando': return 'conectando…';
      case 'reconectando': return 'reconectando…';
      default: return 'sin conexión';
    }
  });
}