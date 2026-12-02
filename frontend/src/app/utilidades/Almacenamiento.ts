//funciones para guardar datos en el navegador
export function leerLocal(clave: string): string | null {
  try { return localStorage.getItem(clave); } catch { return null; }
}
export function guardarLocal(clave: string, valor: string): void {
  try { localStorage.setItem(clave, valor); } catch { /* sin almacenamiento disponible */ }
}

//sessionStorage, se borra al cerrar la pestaña
export function leerSesion(clave: string): string | null {
  try { return sessionStorage.getItem(clave); } catch { return null; }
}
export function guardarSesion(clave: string, valor: string): void {
  try { sessionStorage.setItem(clave, valor); } catch { /* sin almacenamiento disponible */ }
}
export function borrarSesion(clave: string): void {
  try { sessionStorage.removeItem(clave); } catch { /* sin almacenamiento disponible */ }
}

//cookies del lado del navegador
export function leerCookie(nombre: string): string | null {
  const par = document.cookie.split('; ').find((c) => c.startsWith(nombre + '='));
  return par ? decodeURIComponent(par.split('=')[1]) : null;
}
export function ponerCookie(nombre: string, valor: string, dias: number): void {
  const caduca = new Date(Date.now() + dias * 86400000).toUTCString();
  const seguro = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${nombre}=${encodeURIComponent(valor)}; expires=${caduca}; path=/; SameSite=Lax${seguro}`;
}