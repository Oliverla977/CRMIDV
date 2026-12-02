import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Protege rutas: solo deja pasar usuarios autenticados con Google.
 * Si no hay sesión, redirige a /login conservando la URL solicitada.
 * Sirve tanto para `canActivate` como para `canActivateChild`.
 */
export const authGuard = async (_route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const user = await authService.whenReady();
  if (user) {
    return true;
  }
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Evita que un usuario ya autenticado vuelva a ver la pantalla de login. */
export const guestGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const user = await authService.whenReady();
  return user ? router.createUrlTree(['/dashboard']) : true;
};
