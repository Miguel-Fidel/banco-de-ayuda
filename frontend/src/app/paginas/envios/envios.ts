import { Component, OnInit, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../../servicios/api';
import { Auth } from '../../servicios/auth';
import { TiempoReal } from '../../servicios/tiempo-real';
import { EnvioLista } from '../../modelos/api';
import { EstadoConexion } from '../../componentes/estado-conexion/estado-conexion';
import { textoError } from '../../utilidades/errores';
import { fechaLocal } from '../../utilidades/fechas';

@Component({
  selector: 'app-envios',
  imports: [FormsModule, RouterLink, EstadoConexion],
  templateUrl: './envios.html',
  styleUrl: './envios.scss',
})
export class Envios implements OnInit {
  private api = inject(Api);
  private tiempoReal = inject(TiempoReal);
  protected auth = inject(Auth);

  // solo reaccionamos a eventos que lleguen después de abrir esta vista
  private desde = Date.now();

  lista = signal<EnvioLista[]>([]);
  estado = signal('');
  cargando = signal(true);
  error = signal('');
  aviso = signal('');

  protected estados = ['Solicitado', 'Asignado', 'En ruta', 'Llegó', 'Entregado', 'Incidencia', 'Cancelado'];
  protected fecha = fechaLocal;

  constructor() {
    effect(() => {
      const ev = this.tiempoReal.ultimoEvento();
      if (!ev || ev.hora.getTime() < this.desde) return;
      untracked(() => {
        const d = ev.datos as { id?: number; centro?: string } | null;
        this.aviso.set(
          ev.nombre === 'envio_nuevo'
            ? `Nuevo envío #${d?.id} para el centro ${d?.centro}.`
            : `Actualización en vivo: ${ev.nombre.replaceAll('_', ' ')}.`,
        );
        void this.cargar(true); // recarga la tabla sin tapar la pantalla
      });
    });
  }

  async ngOnInit() {
    await this.cargar();
    await this.tiempoReal.iniciar();
  }

  async cambiarFiltro(valor: string) {
    this.estado.set(valor);
    await this.cargar();
  }

  private async cargar(silencioso = false) {
    if (!silencioso) this.cargando.set(true);
    this.error.set('');
    try {
      this.lista.set(await this.api.envios(this.estado()));
    } catch (e) {
      this.error.set(textoError(e));
    } finally {
      this.cargando.set(false);
    }
  }
}