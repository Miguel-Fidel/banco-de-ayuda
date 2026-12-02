import { guardarLocal, leerLocal } from './Almacenamiento';

export const TAMANOS = ['100', '115', '130', '150'];

// Lee lo que se guardó la última vez
export function leerContraste(): boolean {
  return leerLocal('altoContraste') === 'true';
}

export function leerTamano(): string {
  const guardado = leerLocal('tamanoLetra');
  if (guardado === null) {
    return '100';
  }
  return guardado;
}

//aplican el cambio a la página y lo guardan en localStorage
export function aplicarContraste(activo: boolean): void {
  if (activo) {
    document.documentElement.className = 'alto-contraste';
  } else {
    document.documentElement.className = '';
  }
  guardarLocal('altoContraste', activo ? 'true' : 'false');
}

export function aplicarTamano(porcentaje: string): void {
  document.documentElement.style.fontSize = porcentaje + '%';
  guardarLocal('tamanoLetra', porcentaje);
}

//se usa al abrir la página para recuperar lo guardado
export function cargarPreferencias(): void {
  aplicarContraste(leerContraste());
  aplicarTamano(leerTamano());
}