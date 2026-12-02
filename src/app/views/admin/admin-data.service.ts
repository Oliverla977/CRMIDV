import { Injectable } from '@angular/core';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  QueryDocumentSnapshot,
  startAfter,
  Timestamp,
  updateDoc
} from 'firebase/firestore';
import { db } from '../../core/firebase';
import { AUTH_LOGS_COLLECTION, AuthEvent } from '../../core/auth/auth-log.service';
import { DeviceInfo } from '../../core/auth/device-info';
import { AppUser, USERS_COLLECTION } from '../../core/users/user.service';
import { Role, RoleId, ROLES_COLLECTION } from '../../core/users/roles';

export interface AuthLogEntry {
  id: string;
  event: AuthEvent;
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  provider: string;
  sessionId: string | null;
  createdAt: Timestamp | null;
  device: DeviceInfo;
}

export interface AuthLogPage {
  items: AuthLogEntry[];
  /** Cursor para pedir la siguiente página; null si no hay más. */
  next: QueryDocumentSnapshot | null;
}

/** Lecturas de Firestore para el módulo de administración (solo administradores). */
@Injectable({ providedIn: 'root' })
export class AdminDataService {

  async getAuthLogs(pageSize: number, after: QueryDocumentSnapshot | null = null): Promise<AuthLogPage> {
    const base = collection(db, AUTH_LOGS_COLLECTION);
    const q = after
      ? query(base, orderBy('createdAt', 'desc'), startAfter(after), limit(pageSize))
      : query(base, orderBy('createdAt', 'desc'), limit(pageSize));
    const snapshot = await getDocs(q);
    return {
      items: snapshot.docs.map(d => ({ id: d.id, ...d.data() }) as AuthLogEntry),
      next: snapshot.docs.length === pageSize ? snapshot.docs[snapshot.docs.length - 1] : null
    };
  }

  async getUsers(): Promise<AppUser[]> {
    const snapshot = await getDocs(query(collection(db, USERS_COLLECTION), orderBy('lastLoginAt', 'desc')));
    return snapshot.docs.map(d => d.data() as AppUser);
  }

  async getRoles(): Promise<Role[]> {
    const snapshot = await getDocs(query(collection(db, ROLES_COLLECTION), orderBy('order')));
    return snapshot.docs.map(d => ({ ...d.data(), id: d.id }) as Role);
  }

  /** Cambia el rol de un usuario. Las reglas solo lo permiten a administradores y no sobre sí mismos. */
  updateUserRole(uid: string, roleId: RoleId): Promise<void> {
    return updateDoc(doc(db, USERS_COLLECTION, uid), { roleId });
  }
}
