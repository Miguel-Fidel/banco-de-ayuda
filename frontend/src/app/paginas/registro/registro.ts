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

  nombre = signal('');
  correo = signal('');
  contrasena = signal('');
  rol = signal('beneficiario');
  direccion = signal('');
  necesidades = signal('');

  error = signal('');
  cargando = signal(false);

  async crearCuenta() {
    this.error.set('');
    this.cargando.set(true);
    try {
      await this.auth.registrar({
        nombre: this.nombre().trim(),
        correo: this.correo().trim(),
        contrasena: this.contrasena(),
        rol: this.rol(),
        direccion: this.direccion().trim(),
        necesidadesAccesibilidad: this.rol() === 'beneficiario' ? this.necesidades().trim() : '',
      });
      // Si se registró bien, iniciamos sesión de una vez
      await this.auth.login(this.correo().trim(), this.contrasena());
      await this.router.navigate(['/panel']);
    } catch (e) {
      this.error.set(this.auth.mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }
}