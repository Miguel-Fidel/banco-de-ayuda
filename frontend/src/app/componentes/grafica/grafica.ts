import {
  AfterViewInit, Component, ElementRef, OnDestroy, effect, input, viewChild,
} from '@angular/core';
import { Chart, ChartConfiguration, ChartType, registerables } from 'chart.js';

Chart.register(...registerables);

// colores distinguibles también para personas con daltonismo
const PALETA = ['#0b5cab', '#ff9800', '#2e7d32', '#8e24aa', '#c62828', '#00838f', '#6d4c41'];

@Component({
  selector: 'app-grafica',
  template: `
    <div class="grafica">
      <canvas #lienzo role="img" [attr.aria-label]="descripcion()"></canvas>
    </div>
  `,
  styleUrl: './grafica.scss',
})
export class Grafica implements AfterViewInit, OnDestroy {
  tipo = input<string>('bar');
  titulo = input('');
  etiquetas = input<string[]>([]);
  valores = input<number[]>([]);
  descripcion = input('Gráfica');

  private lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private grafica?: Chart;
  private listo = false;

  constructor() {
    // si cambian los datos, se vuelve a dibujar
    effect(() => {
      this.dibujar(this.tipo(), this.titulo(), this.etiquetas(), this.valores());
    });
  }

  ngAfterViewInit() {
    this.listo = true;
    this.dibujar(this.tipo(), this.titulo(), this.etiquetas(), this.valores());
  }

  private dibujar(tipo: string, titulo: string, etiquetas: string[], valores: number[]) {
    if (!this.listo) return;
    this.grafica?.destroy();

    // el color del texto sigue al tema, así se lee también en alto contraste
    const texto = getComputedStyle(document.documentElement).getPropertyValue('--texto').trim() || '#1b2430';
    Chart.defaults.color = texto;

    const config: ChartConfiguration = {
      type: tipo as ChartType,
      data: {
        labels: etiquetas,
        datasets: [{
          label: titulo || 'Total',
          data: valores,
          backgroundColor: etiquetas.map((_, i) => PALETA[i % PALETA.length]),
          borderColor: '#000000',
          borderWidth: 1,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: tipo !== 'bar' },
          title: { display: !!titulo, text: titulo },
        },
      },
    };
    if (tipo === 'bar') {
      config.options!.scales = { y: { beginAtZero: true, ticks: { precision: 0 } } };
    }

    this.grafica = new Chart(this.lienzo().nativeElement, config);
  }

  ngOnDestroy() {
    this.grafica?.destroy();
  }
}