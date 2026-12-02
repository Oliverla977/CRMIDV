import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { adminGuard } from './admin.guard';
import { AuthService } from './auth.service';
import { UserService } from '../users/user.service';

describe('adminGuard', () => {
  let user: object | null;
  let roleId: string | null;

  beforeEach(() => {
    user = { uid: 'u1' };
    roleId = 'administrador';
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { whenReady: () => Promise.resolve(user) } },
        { provide: UserService, useValue: { loadProfile: () => Promise.resolve(roleId ? { roleId } : null) } }
      ]
    });
  });

  const run = () => TestBed.runInInjectionContext(
    () => adminGuard({} as ActivatedRouteSnapshot, { url: '/admin/usuarios' } as RouterStateSnapshot)
  ) as Promise<boolean | UrlTree>;
  const url = (result: boolean | UrlTree) => TestBed.inject(Router).serializeUrl(result as UrlTree);

  it('allows administrators', async () => {
    expect(await run()).toBe(true);
  });

  it('sends users without the admin role to /dashboard', async () => {
    roleId = 'sin_permisos';
    expect(url(await run())).toBe('/dashboard');
  });

  it('sends users without a profile to /dashboard', async () => {
    roleId = null;
    expect(url(await run())).toBe('/dashboard');
  });

  it('sends users without a session to /login', async () => {
    user = null;
    expect(url(await run())).toBe('/login');
  });
});
