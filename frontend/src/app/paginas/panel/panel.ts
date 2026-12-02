import { Component, inject } from '@angular/core';
import { Auth } from '../../servicios/auth';

@Component({
  selector: 'app-panel',
  imports: [],
  templateUrl: './panel.html',
  styleUrl: './panel.scss',
})
export class Panel {
  protected auth = inject(Auth);
}