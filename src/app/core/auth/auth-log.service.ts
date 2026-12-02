import { Injectable } from '@angular/core';
import { User } from 'firebase/auth';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { getDeviceInfo } from './device-info';

export type AuthEvent = 'login' | 'logout';

/** Colección donde se guarda la bitácora de inicios y cierres de sesión. */
export const AUTH_LOGS_COLLECTION = 'authLogs';

const SESSION_KEY = 'crm.authSessionId';

@Injectable({ providedIn: 'root' })
export class AuthLogService {

  /**
   * Registra un evento de sesión. Debe llamarse mientras el usuario
   * sigue autenticado (las reglas de Firestore exigen `request.auth`).
   */
  async log(event: AuthEvent, user: User): Promise<void> {
    const sessionId = event === 'login' ? this.#startSession() : this.#endSession();

    await addDoc(collection(db, AUTH_LOGS_COLLECTION), {
      event,
      uid: user.uid,
      email: user.email ?? null,
      displayName: user.displayName?.slice(0, 100) ?? null,
      photoURL: user.photoURL && user.photoURL.length <= 500 ? user.photoURL : null,
      provider: (user.providerData[0]?.providerId ?? 'unknown').slice(0, 50),
      sessionId,
      createdAt: serverTimestamp(),
      device: getDeviceInfo()
    });
  }

  /** Genera un id para relacionar el login con su logout correspondiente. */
  #startSession(): string {
    const id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
    return id;
  }

  #endSession(): string | null {
    const id = localStorage.getItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    return id;
  }
}
