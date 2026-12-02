export interface Insumo {
  id: number;
  nombre: string;
  cantidad: number;
  unidad: string | null;
  categoria: string | null;
}

export interface Centro {
  id: number;
  nombre: string;
  direccion: string | null;
  latitud: number;
  longitud: number;
}

export interface EnvioLista {
  id: number;
  estado: string;
  fechaSolicitud: string;
  fechaEntrega: string | null;
  centro: string | null;
  beneficiario: string;
  prioridad: number;
  repartidor: string | null;
}

export interface EnvioDetalle extends EnvioLista {
  centroLat: number | null;
  centroLng: number | null;
  direccion: string | null;
  destinoLat: number | null;
  destinoLng: number | null;
  necesidades: string | null;
}

export interface ItemEnvio {
  nombre: string;
  cantidad: number;
  unidad: string | null;
}

export interface PuntoTrayectoria {
  latitud: number;
  longitud: number;
  fecha: string;
}

export interface RespuestaDetalle {
  envio: EnvioDetalle;
  items: ItemEnvio[];
  trayectoria: PuntoTrayectoria[];
}

export interface ItemSolicitud {
  nombre: string;
  cantidad: number;
}

export interface Solicitud {
  latitud: number;
  longitud: number;
  direccion: string;
  items: ItemSolicitud[];
}

export interface RespuestaSolicitud {
  id: number;
  centro: string;
  estado: string;
}

export interface Conteo {
  etiqueta: string;
  total: number;
}