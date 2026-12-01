import { Injectable, signal } from '@angular/core';
import { Usuario } from '../modelos/usuario';

@Injectable({ providedIn: 'root' })
export class Auth {
  usuario = signal<Usuario | null>(null);

  login(correo: string, contrasena: string): Promise<void> {
    return fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo, contrasena }),
    })
      .then((respuesta) => {
        if (!respuesta.ok) {
          throw new Error('Correo o contraseña incorrectos.');
        }
        return respuesta.json();
      })
      .then((datos: Usuario) => {
        this.usuario.set(datos);
      });
  }
}