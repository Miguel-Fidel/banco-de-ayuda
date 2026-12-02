import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Usuario } from '../modelos/usuario'

export interface DatosRegistro {
  nombre: string;
  correo: string;
  contrasena: string;
  rol: string;
  direccion: string;
  necesidadesAccesibilidad: string;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private http = inject(HttpClient);

  // Quién tiene la sesión abierta (null = nadie)
  usuario = signal<Usuario | null>(null);
  // Para saber si ya preguntamos al servidor
  cargada = signal(false);

  // Pregunta al servidor si la cookie de sesión sigue siendo válida
  async cargarSesion(): Promise<void> {
    try {
      this.usuario.set(await firstValueFrom(this.http.get<Usuario>('/api/auth/yo')));
    } catch {
      this.usuario.set(null);
    } finally {
      this.cargada.set(true);
    }
  }

  async login(correo: string, contrasena: string): Promise<void> {
    const u = await firstValueFrom(
      this.http.post<Usuario>('/api/auth/login', { correo, contrasena })
    );
    this.usuario.set(u);
  }

  async registrar(datos: DatosRegistro): Promise<void> {
    await firstValueFrom(this.http.post('/api/auth/registro', datos));
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post('/api/auth/logout', {}));
    } finally {
      this.usuario.set(null);
    }
  }

  // Convierte cualquier error en un texto que se le puede mostrar a la persona
  mensajeError(e: unknown): string {
    if (e instanceof HttpErrorResponse) {
      if (e.status === 0) return 'No hay conexión con el servidor. Intenta de nuevo.';
      if (e.status === 401) return 'Correo o contraseña incorrectos.';
      if (e.error?.error) return e.error.error;
      return `El servidor respondió con error ${e.status}.`;
    }
    return 'Ocurrió un error inesperado.';
  }
}