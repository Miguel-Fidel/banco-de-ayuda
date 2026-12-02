import { Routes } from '@angular/router';
import { Layout } from './componentes/layout/layout';
import { protegerRutasGuard } from './guards/proteger-rutas-guard';
import { Login } from './paginas/login/login';
import { Registro } from './paginas/registro/registro';
import { Dashboard } from './paginas/dashboard/dashboard';
import { Mapa } from './paginas/mapa/mapa';
import { NuevaSolicitud } from './paginas/nueva-solicitud/nueva-solicitud';
import { Envios } from './paginas/envios/envios';
import { DetalleEnvio } from './paginas/detalle-envio/detalle-envio';
import { Repartidor } from './paginas/repartidor/repartidor';
import { Centros } from './paginas/centros/centros';
import { MisSolicitudes } from './paginas/mis-solicitudes/mis-solicitudes';
import { Estadisticas } from './paginas/estadisticas/estadisticas';
import { Perfil } from './paginas/perfil/perfil';

export const routes: Routes = [
  // Vistas sin menú
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },

  // Vistas con menú (dentro del layout), solo si hay sesión
  {
    path: '',
    component: Layout,
    canActivate: [protegerRutasGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard },
      { path: 'mapa', component: Mapa },
      { path: 'nueva-solicitud', component: NuevaSolicitud },
      { path: 'envios', component: Envios },
      { path: 'envios/:id', component: DetalleEnvio },
      { path: 'repartidor', component: Repartidor },
      { path: 'centros', component: Centros },
      { path: 'mis-solicitudes', component: MisSolicitudes },
      { path: 'estadisticas', component: Estadisticas },
      { path: 'perfil', component: Perfil },
    ],
  },

  // Cualquier URL que no exista
  { path: '**', redirectTo: '' },
];