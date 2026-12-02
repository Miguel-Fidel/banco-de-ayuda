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
        if (respuesta.status === 401) {
          throw new Error('Correo o contraseña incorrectos.');
        }
        if (!respuesta.ok) {
          throw new Error('El servidor respondió con un error (' + respuesta.status + ').');
        }
        return respuesta.json();
      })
      .then((datos: Usuario) => {
        this.usuario.set(datos);
      });
  }

  registro(nombre: string, correo: string, contrasena: string, rol: string): Promise<void> {
    return fetch('/api/auth/registro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, correo, contrasena, rol }),
    }).then((respuesta) => {
      if (respuesta.status === 409) {
        throw new Error('Ese correo ya está registrado.');
      }
      if (!respuesta.ok) {
        throw new Error('El servidor respondió con un error (' + respuesta.status + ').');
      }
    });
  }

  cargarSesion(): Promise<boolean> {
    return fetch('/api/auth/yo')
      .then((respuesta) => {
        if (!respuesta.ok) {
          return false;
        }
        return respuesta.json().then((datos: Usuario) => {
          this.usuario.set(datos);
          return true;
        });
      })
      .catch(() => false);
  }

  salir(): Promise<void> {
    return fetch('/api/auth/logout', { method: 'POST' }).then(() => {
      this.usuario.set(null);
    });
  }
}