import { Injectable } from '@angular/core';

export interface Coordenadas {
  lat: number;
  lng: number;
  precision: number;
}

@Injectable({ providedIn: 'root' })
export class Ubicacion {
  // pide permiso al navegador y devuelve las coordenadas, o falla con un mensaje claro
  obtener(): Promise<Coordenadas> {
    return new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        reject(new Error('Tu navegador no permite obtener la ubicación. Márcala en el mapa.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          precision: pos.coords.accuracy,
        }),
        (err) => reject(new Error(this.explicar(err))),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      );
    });
  }

  private explicar(err: GeolocationPositionError): string {
    switch (err.code) {
      case err.PERMISSION_DENIED:
        return 'No diste permiso para usar tu ubicación. Puedes marcarla tocando el mapa.';
      case err.POSITION_UNAVAILABLE:
        return 'No se pudo determinar tu ubicación. Márcala tocando el mapa.';
      case err.TIMEOUT:
        return 'Tardó demasiado en obtener tu ubicación. Intenta otra vez o márcala en el mapa.';
      default:
        return 'No se pudo obtener tu ubicación.';
    }
  }
}