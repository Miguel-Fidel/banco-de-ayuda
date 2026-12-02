import { Component, signal } from '@angular/core';
import {
  TAMANOS, aplicarContraste, aplicarTamano, leerContraste, leerTamano,
} from '../../utilidades/preferencias';

@Component({
  selector: 'app-accesibilidad',
  imports: [],
  templateUrl: './accesibilidad.html',
  styleUrl: './accesibilidad.scss',
})
export class Accesibilidad {
  tamanos = TAMANOS;
  altoContraste = signal(leerContraste());
  tamanoLetra = signal(leerTamano());

  alternarContraste(): void {
    this.altoContraste.update((valor) => !valor);
    aplicarContraste(this.altoContraste());
  }

  cambiarTamano(porcentaje: string): void {
    this.tamanoLetra.set(porcentaje);
    aplicarTamano(porcentaje);
  }

  restablecer(): void {
    this.altoContraste.set(false);
    this.tamanoLetra.set('100');
    aplicarContraste(false);
    aplicarTamano('100');
  }
}