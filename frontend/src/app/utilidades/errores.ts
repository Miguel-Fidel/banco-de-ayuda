import { HttpErrorResponse } from '@angular/common/http';

// convierte cualquier error en un texto que se le puede mostrar a la persona
export function textoError(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'No hay conexión con el servidor. Intenta de nuevo.';
    if (e.status === 401) return 'Tu sesión terminó. Entra de nuevo.';
    if (e.status === 403) return 'No tienes permiso para hacer esto.';
    if (e.error?.error) return e.error.error;
    return `El servidor respondió con error ${e.status}.`;
  }
  return 'Ocurrió un error inesperado.';
}