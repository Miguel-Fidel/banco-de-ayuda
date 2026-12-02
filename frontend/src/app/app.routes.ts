import { Routes } from '@angular/router';
import { Inicio } from './paginas/inicio/inicio';
import { Login } from './paginas/login/login';
import { Registro } from './paginas/registro/registro';
import { Panel } from './paginas/panel/panel';
import { Catalogo } from './paginas/catalogo/catalogo';
import { Centros } from './paginas/centros/centros';
import { Solicitar } from './paginas/solicitar/solicitar';
import { Envios } from './paginas/envios/envios';
import { DetalleEnvio } from './paginas/detalle-envio/detalle-envio';
import { Estadisticas } from './paginas/estadisticas/estadisticas';
import { exigirSesion } from './guards/sesion';
import { exigirRol } from './guards/rol';
import { Accesibilidad } from './paginas/accesibilidad/accesibilidad';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },
  { path: 'panel', component: Panel, canActivate: [exigirSesion] },
  { path: 'catalogo', component: Catalogo, canActivate: [exigirSesion] },
  { path: 'centros', component: Centros, canActivate: [exigirSesion] },
  { path: 'solicitar', component: Solicitar, canActivate: [exigirRol('beneficiario')] },
  { path: 'envios', component: Envios, canActivate: [exigirSesion] },
  { path: 'envios/:id', component: DetalleEnvio, canActivate: [exigirSesion] },
  { path: 'estadisticas', component: Estadisticas, canActivate: [exigirSesion] },
  { path: 'accesibilidad', component: Accesibilidad },
  { path: '**', redirectTo: '' },
];