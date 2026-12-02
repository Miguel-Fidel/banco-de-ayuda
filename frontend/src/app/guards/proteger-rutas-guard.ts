import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../servicios/auth';

export const protegerRutasGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);

  // Si ya sabemos quién es el usuario, lo dejamos pasar
  if (auth.usuario() !== null) {
    return true;
  }

  // Si no, le preguntamos al servidor si todavía hay sesión
  return auth.cargarSesion().then((haySesion) => {
    return haySesion ? true : router.createUrlTree(['/login']);
  });
};