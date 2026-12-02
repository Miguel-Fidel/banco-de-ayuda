import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../../servicios/api';
import { Auth } from '../../servicios/auth';
import { EnvioLista } from '../../modelos/api';
import { textoError } from '../../utilidades/errores';
import { fechaLocal } from '../../utilidades/fechas';

@Component({
  selector: 'app-envios',
  imports: [FormsModule, RouterLink],
  templateUrl: './envios.html',
  styleUrl: './envios.scss',
})
export class Envios implements OnInit {
  private api = inject(Api);
  protected auth = inject(Auth);

  lista = signal<EnvioLista[]>([]);
  estado = signal('');
  cargando = signal(true);
  error = signal('');

  protected estados = ['Solicitado', 'Asignado', 'En ruta', 'Llegó', 'Entregado', 'Incidencia', 'Cancelado'];
  protected fecha = fechaLocal;

  async ngOnInit() {
    await this.cargar();
  }

  async cambiarFiltro(valor: string) {
    this.estado.set(valor);
    await this.cargar();
  }

  private async cargar() {
    this.cargando.set(true);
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