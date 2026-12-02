import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../servicios/auth';

// Deja pasar solo a quien tiene sesión; a los demás los manda al login
export const exigirSesion: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);
  if (!auth.cargada()) {
    await auth.cargarSesion();
  }
  return auth.usuario() ? true : router.createUrlTree(['/login']);
};