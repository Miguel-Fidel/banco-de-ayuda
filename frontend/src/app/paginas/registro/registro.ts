import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../servicios/auth';

@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink],
  templateUrl: './registro.html',
  styleUrl: './registro.scss',
})
export class Registro {
  private auth = inject(Auth);
  private router = inject(Router);

  roles = ['beneficiario', 'donante', 'repartidor'];

  nombre = signal('');
  correo = signal('');
  contrasena = signal('');
  rol = signal('beneficiario');
  mensaje = signal('');
  cargando = signal(false);

  registrar(): void {
    if (this.nombre().trim() === '' || this.correo().trim() === '' || this.contrasena() === '') {
      this.mensaje.set('Completa todos los campos.');
      return;
    }
    if (this.contrasena().length < 6) {
      this.mensaje.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    this.cargando.set(true);
    this.mensaje.set('');

    this.auth
      .registro(this.nombre().trim(), this.correo().trim(), this.contrasena(), this.rol())
      .then(() => {
        this.router.navigate(['/login']);
      })
      .catch((error) => {
        this.mensaje.set(error.message || 'No se pudo conectar con el servidor.');
      })
      .finally(() => {
        this.cargando.set(false);
      });
  }
}