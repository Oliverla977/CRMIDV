import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { IconSetService } from '@coreui/icons-angular';
import { Timestamp } from 'firebase/firestore';
import { iconSubset } from '../../../icons/icon-subset';
import { AuthService } from '../../../core/auth/auth.service';
import { AppUser } from '../../../core/users/user.service';
import { Role } from '../../../core/users/roles';
import { AdminDataService } from '../admin-data.service';
import { UsersComponent } from './users.component';

const now = Timestamp.now();
const roles: Role[] = [
  { id: 'administrador', name: 'Administrador', description: '', order: 1 },
  { id: 'secretario', name: 'Secretario/a', description: '', order: 6 },
  { id: 'sin_permisos', name: 'Usuario sin permisos', description: '', order: 7 }
];

describe('UsersComponent', () => {
  let fixture: ComponentFixture<UsersComponent>;
  let component: UsersComponent;
  let updateCalls: [string, string][];
  let updateShouldFail: boolean;

  beforeEach(async () => {
    updateCalls = [];
    updateShouldFail = false;
    const users: AppUser[] = [
      { uid: 'a', email: 'ana@gmail.com', displayName: 'Ana', photoURL: null, roleId: 'administrador', createdAt: now, lastLoginAt: now },
      { uid: 'b', email: 'beto@gmail.com', displayName: 'Beto', photoURL: null, roleId: 'sin_permisos', createdAt: now, lastLoginAt: now },
      { uid: 'c', email: 'caro@gmail.com', displayName: 'Caro', photoURL: null, roleId: 'sin_permisos', createdAt: now, lastLoginAt: now }
    ];
    await TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [
        IconSetService,
        provideNoopAnimations(),
        { provide: AuthService, useValue: { user: signal({ uid: 'a' }) } },
        {
          provide: AdminDataService,
          useValue: {
            getUsers: () => Promise.resolve(users),
            getRoles: () => Promise.resolve(roles),
            updateUserRole: (uid: string, roleId: string) => {
              updateCalls.push([uid, roleId]);
              return updateShouldFail ? Promise.reject(new Error('denied')) : Promise.resolve();
            }
          }
        }
      ]
    }).compileComponents();
    TestBed.inject(IconSetService).icons = { ...iconSubset };
    fixture = TestBed.createComponent(UsersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  const el = (): HTMLElement => fixture.nativeElement;
  const rows = () => el().querySelectorAll('tbody tr').length;
  const selectFor = (uid: string): HTMLSelectElement => {
    const index = component.filtered().findIndex(u => u.uid === uid);
    return el().querySelectorAll('tbody tr')[index].querySelector('select') as HTMLSelectElement;
  };
  const choose = async (uid: string, roleId: string) => {
    const select = selectFor(uid);
    select.value = roleId;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    fixture.detectChanges();
  };

  it('renders users and counts them per role', () => {
    expect(rows()).toBe(3);
    expect(component.roleSummary().map(r => r.count)).toEqual([1, 0, 2]);
  });

  it('shows a role select for other users, with their current role selected', () => {
    expect(selectFor('b').value).toBe('sin_permisos');
    expect(selectFor('b').options.length).toBe(3);
  });

  it('does not let the current admin change their own role', () => {
    expect(selectFor('a')).toBeNull();
    expect(el().querySelector('tbody tr')?.textContent).toContain('no puedes cambiar tu propio rol');
  });

  it('saves the new role and updates the summary', async () => {
    await choose('b', 'secretario');
    expect(updateCalls).toEqual([['b', 'secretario']]);
    expect(component.users().find(u => u.uid === 'b')?.roleId).toBe('secretario');
    expect(component.roleSummary().map(r => r.count)).toEqual([1, 1, 1]);
    expect(el().textContent).toContain('Beto ahora tiene el rol "Secretario/a"');
  });

  it('reverts the select and shows an error when saving fails', async () => {
    updateShouldFail = true;
    await choose('c', 'administrador');
    expect(component.users().find(u => u.uid === 'c')?.roleId).toBe('sin_permisos');
    expect(selectFor('c').value).toBe('sin_permisos');
    expect(el().textContent).toContain('No se pudo cambiar el rol de Caro');
  });

  it('filters by role and by search text', () => {
    component.roleFilter.set('sin_permisos');
    fixture.detectChanges();
    expect(rows()).toBe(2);

    component.search.set('caro');
    fixture.detectChanges();
    expect(rows()).toBe(1);
  });
});
