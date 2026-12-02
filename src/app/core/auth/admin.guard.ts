import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserService } from '../users/user.service';
import { AuthService } from './auth.service';

/**
 * Solo deja pasar a usuarios con rol Administrador.
 * El rol se lee de Firestore en cada entrada para reflejar cambios recientes.
 * Las reglas de Firestore aplican la misma restricción a los datos.
 */
export const adminGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const userService = inject(UserService);
  const router = inject(Router);

  const user = await authService.whenReady();
  if (!user) {
    return router.createUrlTree(['/login']);
  }
  try {
    const profile = await userService.loadProfile(user.uid);
    if (profile?.roleId === 'administrador') {
      return true;
    }
  } catch (err) {
    console.error('No se pudo verificar el rol del usuario', err);
  }
  return router.createUrlTree(['/dashboard']);
};
