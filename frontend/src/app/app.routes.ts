import { Routes } from '@angular/router';
import { Inicio } from './paginas/inicio/inicio';
import { Login } from './paginas/login/login';
import { Registro } from './paginas/registro/registro';
import { Panel } from './paginas/panel/panel';
import { exigirSesion } from './guards/sesion';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },
  { path: 'panel', component: Panel, canActivate: [exigirSesion] },
  { path: '**', redirectTo: '' },
];