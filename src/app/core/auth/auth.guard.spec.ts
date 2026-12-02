import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard, guestGuard } from './auth.guard';
import { AuthService } from './auth.service';

describe('auth guards', () => {
  let currentUser: object | null;
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/dashboard' } as RouterStateSnapshot;

  beforeEach(() => {
    currentUser = null;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { whenReady: () => Promise.resolve(currentUser) } }
      ]
    });
  });

  const run = (guard: CanActivateFn) =>
    TestBed.runInInjectionContext(() => guard(route, state)) as Promise<boolean | UrlTree>;

  it('authGuard redirects to /login with returnUrl when there is no session', async () => {
    const result = await run(authGuard);
    const router = TestBed.inject(Router);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fdashboard');
  });

  it('authGuard allows access when signed in', async () => {
    currentUser = { uid: '1' };
    expect(await run(authGuard)).toBe(true);
  });

  it('guestGuard allows /login when there is no session', async () => {
    expect(await run(guestGuard)).toBe(true);
  });

  it('guestGuard sends signed-in users to /dashboard', async () => {
    currentUser = { uid: '1' };
    const result = await run(guestGuard);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/dashboard');
  });
});
