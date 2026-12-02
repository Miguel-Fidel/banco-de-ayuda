import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  Centro, EnvioLista, Insumo, RespuestaDetalle, RespuestaSolicitud, Solicitud, Conteo,
} from '../modelos/api';

// todas las llamadas al backend excepto la sesión que está en auth
@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);

  catalogo() {
    return firstValueFrom(this.http.get<Insumo[]>('/api/catalogo'));
  }

  centros() {
    return firstValueFrom(this.http.get<Centro[]>('/api/centros'));
  }

  insumosDeCentro(id: number) {
    return firstValueFrom(this.http.get<Insumo[]>(`/api/centros/${id}/insumos`));
  }

  envios(estado = '') {
    const params: Record<string, string> = estado ? { estado } : {};
    return firstValueFrom(this.http.get<EnvioLista[]>('/api/envios', { params }));
  }

  envio(id: number) {
    return firstValueFrom(this.http.get<RespuestaDetalle>(`/api/envios/${id}`));
  }

  solicitar(datos: Solicitud) {
    return firstValueFrom(this.http.post<RespuestaSolicitud>('/api/envios', datos));
  }
    estadoEnvios() {
    return firstValueFrom(this.http.get<Conteo[]>('/api/estadisticas/por-estado'));
  }

  categoriaEnvios() {
    return firstValueFrom(this.http.get<Conteo[]>('/api/estadisticas/por-categoria'));
  }

  centroEnvios() {
    return firstValueFrom(this.http.get<Conteo[]>('/api/estadisticas/por-centro'));
  }
}