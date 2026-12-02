import { DeviceInfo } from '../../core/auth/device-info';

/** Color de CoreUI para la insignia de cada rol. */
export const ROLE_COLORS: Record<string, string> = {
  administrador: 'danger',
  tesorero_general: 'primary',
  tesorero_caballeros: 'info',
  tesorero_damas: 'info',
  tesorero_jovenes: 'info',
  secretario: 'warning',
  sin_permisos: 'secondary'
};

export function roleColor(roleId: string): string {
  return ROLE_COLORS[roleId] ?? 'secondary';
}

export function deviceIcon(type: DeviceInfo['deviceType'] | undefined): string {
  switch (type) {
    case 'mobile':
      return 'cilMobile';
    case 'tablet':
      return 'cilTablet';
    default:
      return 'cilScreenDesktop';
  }
}

/** Inicial para el avatar cuando el usuario no tiene foto. */
export function initialOf(name: string | null, email: string | null): string {
  return (name || email || '?').charAt(0).toUpperCase();
}

/** Normaliza texto para búsquedas sin distinguir mayúsculas ni acentos. */
export function normalize(value: string | null | undefined): string {
  return (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
