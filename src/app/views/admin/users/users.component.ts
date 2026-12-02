import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import {
  AlertComponent,
  AvatarComponent,
  BadgeComponent,
  ButtonDirective,
  CardBodyComponent,
  CardComponent,
  CardFooterComponent,
  CardHeaderComponent,
  ColComponent,
  FormControlDirective,
  FormSelectDirective,
  InputGroupComponent,
  InputGroupTextDirective,
  RowComponent,
  SpinnerComponent,
  TableDirective
} from '@coreui/angular';
import { IconDirective } from '@coreui/icons-angular';
import { AuthService } from '../../../core/auth/auth.service';
import { AppUser } from '../../../core/users/user.service';
import { Role, RoleId } from '../../../core/users/roles';
import { AdminDataService } from '../admin-data.service';
import { initialOf, normalize, roleColor } from '../admin-ui';

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  imports: [
    DatePipe, IconDirective, CardComponent, CardHeaderComponent, CardBodyComponent, CardFooterComponent,
    RowComponent, ColComponent, TableDirective, AvatarComponent, BadgeComponent, ButtonDirective,
    InputGroupComponent, InputGroupTextDirective, FormControlDirective, FormSelectDirective,
    SpinnerComponent, AlertComponent
  ]
})
export class UsersComponent implements OnInit {

  readonly #data = inject(AdminDataService);
  readonly #auth = inject(AuthService);

  /** uid del administrador actual: no puede cambiarse su propio rol. */
  readonly currentUid = computed(() => this.#auth.user()?.uid ?? null);

  readonly users = signal<AppUser[]>([]);
  readonly roles = signal<Role[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  /** uids cuyo cambio de rol se está guardando. */
  readonly saving = signal<ReadonlySet<string>>(new Set());

  readonly search = signal('');
  readonly roleFilter = signal('');

  readonly roleNames = computed(() => new Map(this.roles().map(r => [r.id as string, r.name])));

  /** Cantidad de usuarios por rol, en el orden de la colección `roles`. */
  readonly roleSummary = computed(() => {
    const counts = new Map<string, number>();
    for (const user of this.users()) {
      counts.set(user.roleId, (counts.get(user.roleId) ?? 0) + 1);
    }
    return this.roles().map(role => ({ ...role, count: counts.get(role.id) ?? 0 }));
  });

  readonly filtered = computed(() => {
    const term = normalize(this.search().trim());
    const role = this.roleFilter();
    return this.users().filter(user =>
      (!role || user.roleId === role) &&
      (!term || normalize(`${user.displayName} ${user.email}`).includes(term))
    );
  });

  readonly roleColor = roleColor;
  readonly initialOf = initialOf;

  ngOnInit(): void {
    void this.reload();
  }

  async reload(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [users, roles] = await Promise.all([this.#data.getUsers(), this.#data.getRoles()]);
      this.users.set(users);
      this.roles.set(roles);
    } catch (err) {
      console.error(err);
      this.error.set('No se pudo cargar el listado de usuarios. Verifica que tu usuario tenga rol de Administrador.');
    } finally {
      this.loading.set(false);
    }
  }

  roleName(roleId: string): string {
    return this.roleNames().get(roleId) ?? roleId;
  }

  isSaving(uid: string): boolean {
    return this.saving().has(uid);
  }

  async changeRole(user: AppUser, event: Event): Promise<void> {
    const select = event.target as HTMLSelectElement;
    const roleId = select.value as RoleId;
    if (roleId === user.roleId || this.isSaving(user.uid)) {
      return;
    }

    this.error.set(null);
    this.success.set(null);
    this.saving.update(set => new Set(set).add(user.uid));
    try {
      await this.#data.updateUserRole(user.uid, roleId);
      this.users.update(list => list.map(u => u.uid === user.uid ? { ...u, roleId } : u));
      this.success.set(`${user.displayName || user.email} ahora tiene el rol "${this.roleName(roleId)}".`);
    } catch (err) {
      console.error(err);
      select.value = user.roleId;
      this.error.set(`No se pudo cambiar el rol de ${user.displayName || user.email}. Inténtalo de nuevo.`);
    } finally {
      this.saving.update(set => {
        const next = new Set(set);
        next.delete(user.uid);
        return next;
      });
    }
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  onRoleFilter(event: Event): void {
    this.roleFilter.set((event.target as HTMLSelectElement).value);
  }
}
