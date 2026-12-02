import { computed, Injectable, signal } from '@angular/core';
import { User } from 'firebase/auth';
import { doc, FieldValue, getDoc, runTransaction, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { DEFAULT_ROLE_ID, RoleId } from './roles';

export const USERS_COLLECTION = 'users';

/** Documento `users/{uid}`. */
export interface AppUser {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  roleId: RoleId;
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
}

@Injectable({ providedIn: 'root' })
export class UserService {

  readonly #profile = signal<AppUser | null>(null);

  /** Perfil (`users/{uid}`) del usuario con sesión activa. */
  readonly profile = this.#profile.asReadonly();
  readonly isAdmin = computed(() => this.#profile()?.roleId === 'administrador');

  /** Lee el perfil desde Firestore y lo deja disponible en `profile`. */
  async loadProfile(uid: string): Promise<AppUser | null> {
    const snapshot = await getDoc(doc(db, USERS_COLLECTION, uid));
    const profile = snapshot.exists() ? snapshot.data() as AppUser : null;
    this.#profile.set(profile);
    return profile;
  }

  clearProfile(): void {
    this.#profile.set(null);
  }

  /**
   * Crea o actualiza `users/{uid}` al iniciar sesión.
   * - Primera vez: guarda los datos con rol "sin permisos" y fecha de registro.
   * - Ya existe: actualiza la fecha de último login y, si cambiaron, nombre y foto.
   */
  async syncOnLogin(user: User): Promise<void> {
    const ref = doc(db, USERS_COLLECTION, user.uid);
    const displayName = user.displayName?.slice(0, 100) ?? null;
    const photoURL = user.photoURL && user.photoURL.length <= 500 ? user.photoURL : null;

    await runTransaction(db, async tx => {
      const snapshot = await tx.get(ref);

      if (!snapshot.exists()) {
        tx.set(ref, {
          uid: user.uid,
          email: user.email,
          displayName,
          photoURL,
          roleId: DEFAULT_ROLE_ID,
          createdAt: serverTimestamp(),
          lastLoginAt: serverTimestamp()
        });
        return;
      }

      const current = snapshot.data() as AppUser;
      const changes: Record<string, string | null | FieldValue> = { lastLoginAt: serverTimestamp() };
      if (current.displayName !== displayName) {
        changes['displayName'] = displayName;
      }
      if (current.photoURL !== photoURL) {
        changes['photoURL'] = photoURL;
      }
      tx.update(ref, changes);
    });

    await this.loadProfile(user.uid);
  }
}
