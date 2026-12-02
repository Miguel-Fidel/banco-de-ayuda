// el servidor guarda las fechas en hora UTC pero las manda sin la z
// se la agregamos para que el navegador las convierta a la hora local
export function fechaLocal(valor: string | null): string {
  if (!valor) return '—';
  const iso = /Z|[+-]\d\d:\d\d$/.test(valor) ? valor : valor + 'Z';
  return new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
}