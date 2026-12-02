import { Component, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FirebaseError } from 'firebase/app';
import {
  AlertComponent,
  ButtonDirective,
  CardBodyComponent,
  CardComponent,
  ColComponent,
  ContainerComponent,
  RowComponent,
  SpinnerComponent
} from '@coreui/angular';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  imports: [ContainerComponent, RowComponent, ColComponent, CardComponent, CardBodyComponent, ButtonDirective, SpinnerComponent, AlertComponent]
})
export class LoginComponent {

  readonly #authService = inject(AuthService);
  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly year = new Date().getFullYear();

  constructor() {
    // Si la sesión se establece (login o sesión restaurada), entra al sistema.
    effect(() => {
      if (this.#authService.isAuthenticated()) {
        void this.#router.navigateByUrl(this.#returnUrl());
      }
    });
  }

  async loginWithGoogle(): Promise<void> {
    if (this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      await this.#authService.signInWithGoogle();
    } catch (err) {
      this.error.set(this.#errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  /** Solo acepta rutas internas para evitar redirecciones abiertas. */
  #returnUrl(): string {
    const url = this.#route.snapshot.queryParamMap.get('returnUrl');
    return url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/login')
      ? url
      : '/dashboard';
  }

  #errorMessage(err: unknown): string | null {
    const code = err instanceof FirebaseError ? err.code : '';
    switch (code) {
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return null;
      case 'auth/popup-blocked':
        return 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes para este sitio e inténtalo de nuevo.';
      case 'auth/network-request-failed':
        return 'No hay conexión. Revisa tu internet e inténtalo de nuevo.';
      case 'auth/unauthorized-domain':
        return 'Este dominio no está autorizado en Firebase Authentication.';
      case 'auth/user-disabled':
        return 'Tu cuenta está deshabilitada. Contacta al administrador.';
      default:
        return 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.';
    }
  }
}
