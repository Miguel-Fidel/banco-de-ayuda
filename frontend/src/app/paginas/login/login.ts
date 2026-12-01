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
  mensaje = signal('');
  cargando = signal(false);

  entrar(): void {
    if (this.correo().trim() === '' || this.contrasena() === '') {
      this.mensaje.set('Escribe tu correo y tu contraseña.');
      return;
    }

    this.cargando.set(true);
    this.mensaje.set('');

    this.auth
      .login(this.correo().trim(), this.contrasena())
      .then(() => {
        this.router.navigate(['/dashboard']);
      })
      .catch((error) => {
        this.mensaje.set(error.message || 'No se pudo conectar con el servidor.');
      })
      .finally(() => {
        this.cargando.set(false);
      });
  }
}