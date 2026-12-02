import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './servicios/auth';
import { cargarPreferencias } from './utilidades/preferencias';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  protected auth = inject(Auth);
  private router = inject(Router);

  async ngOnInit() {
    cargarPreferencias();
    await this.auth.cargarSesion();
  }

  async salir() {
    await this.auth.logout();
    await this.router.navigate(['/']);
  }
}