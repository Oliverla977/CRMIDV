import { computed, inject, Injectable, signal } from '@angular/core';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User
} from 'firebase/auth';
import { auth } from '../firebase';
import { AuthLogService } from './auth-log.service';
import { UserService } from '../users/user.service';

/** Tiempo máximo que el logout espera a que se guarde el log antes de cerrar sesión. */
const LOGOUT_LOG_TIMEOUT_MS = 4000;

@Injectable({ providedIn: 'root' })
export class AuthService {

  readonly #authLog = inject(AuthLogService);
  readonly #users = inject(UserService);
  readonly #user = signal<User | null>(auth.currentUser);

  /** Usuario autenticado actual (null si no hay sesión). */
  readonly user = this.#user.asReadonly();
  readonly isAuthenticated = computed(() => this.#user() !== null);

  constructor() {
    onAuthStateChanged(auth, user => {
      this.#user.set(user);
      if (user) {
        // Carga el rol para el menú (también al restaurar una sesión guardada).
        this.#users.loadProfile(user.uid)
          .catch(err => console.error('No se pudo cargar el perfil del usuario', err));
      } else {
        this.#users.clearProfile();
      }
    });
  }

  /**
   * Espera a que Firebase restaure la sesión persistida (si existe)
   * y devuelve el usuario actual. Lo usan los guards antes de decidir.
   */
  async whenReady(): Promise<User | null> {
    await auth.authStateReady();
    return auth.currentUser;
  }

  async signInWithGoogle(): Promise<User> {
    const provider = new GoogleAuthProvider();
    // Siempre deja elegir la cuenta (útil en equipos compartidos de la iglesia).
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await signInWithPopup(auth, provider);

    // Crea/actualiza users/{uid}. Se espera para que el perfil exista al entrar,
    // pero un error no impide el acceso; solo se reporta en consola.
    try {
      await this.#users.syncOnLogin(credential.user);
    } catch (err) {
      console.error('No se pudo guardar el perfil del usuario', err);
    }

    // El log no bloquea la entrada al sistema; si falla solo se reporta en consola.
    this.#authLog.log('login', credential.user)
      .catch(err => console.error('No se pudo registrar el inicio de sesión', err));

    return credential.user;
  }

  async signOut(): Promise<void> {
    const user = auth.currentUser;
    if (user) {
      // Se registra ANTES de cerrar sesión: después ya no hay credenciales para escribir.
      // El timeout evita que el usuario quede atrapado si no hay conexión.
      try {
        await Promise.race([
          this.#authLog.log('logout', user),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), LOGOUT_LOG_TIMEOUT_MS))
        ]);
      } catch (err) {
        console.error('No se pudo registrar el cierre de sesión', err);
      }
    }
    await signOut(auth);
  }
}
