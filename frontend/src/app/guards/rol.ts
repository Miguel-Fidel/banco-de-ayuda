import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../servicios/auth';

// deja pasar solo a los roles indicados
export const exigirRol = (...roles: string[]): CanActivateFn => async () => {
  const auth = inject(Auth);
  const router = inject(Router);
  if (!auth.cargada()) {
    await auth.cargarSesion();
  }
  const u = auth.usuario();
  if (!u) return router.createUrlTree(['/login']);
  return roles.includes(u.rol) ? true : router.createUrlTree(['/panel']);
};