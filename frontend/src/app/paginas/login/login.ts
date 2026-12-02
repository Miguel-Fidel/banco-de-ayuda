import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../servicios/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private auth = inject(Auth);
  private router = inject(Router);

  correo = signal('');
  contrasena = signal('');
  error = signal('');
  cargando = signal(false);

  async entrar() {
    this.error.set('');
    this.cargando.set(true);
    try {
      await this.auth.login(this.correo(), this.contrasena());
      await this.router.navigate(['/panel']);
    } catch (e) {
      this.error.set(this.auth.mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }
}