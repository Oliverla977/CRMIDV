/**
 * Roles del sistema. Los ids coinciden con los documentos de la colección `roles`
 * (se cargan con `npm run seed:roles`). Si agregas o cambias uno, actualiza también
 * `scripts/roles.json` y la lista de `firestore.rules`.
 */
export const ROLE_IDS = [
  'administrador',
  'tesorero_general',
  'tesorero_caballeros',
  'tesorero_damas',
  'tesorero_jovenes',
  'secretario',
  'sin_permisos'
] as const;

export type RoleId = typeof ROLE_IDS[number];

/** Rol que recibe todo usuario la primera vez que inicia sesión. */
export const DEFAULT_ROLE_ID: RoleId = 'sin_permisos';

export const ROLES_COLLECTION = 'roles';

export interface Role {
  id: RoleId;
  name: string;
  description: string;
  order: number;
}
