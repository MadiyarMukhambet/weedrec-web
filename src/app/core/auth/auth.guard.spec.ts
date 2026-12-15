import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { agronomistGuard, authGuard } from './auth.guard';
import { AuthService } from './auth.service';

describe('auth guards', () => {
  const isLoggedIn = signal(false);
  const isAgronomist = signal(false);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isLoggedIn, isAgronomist } },
      ],
    });
  });

  const run = (guard: typeof authGuard, url = '/fields') =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );
  const serialize = (result: unknown) => TestBed.inject(Router).serializeUrl(result as UrlTree);

  it('sends anonymous users to login with a return URL', () => {
    isLoggedIn.set(false);
    expect(serialize(run(authGuard))).toBe('/login?returnUrl=%2Ffields');
  });

  it('lets signed-in users in', () => {
    isLoggedIn.set(true);
    expect(run(authGuard)).toBe(true);
  });

  it('keeps farmers out of agronomist pages', () => {
    isAgronomist.set(false);
    expect(serialize(run(agronomistGuard, '/users'))).toBe('/dashboard');
  });

  it('lets agronomists into agronomist pages', () => {
    isAgronomist.set(true);
    expect(run(agronomistGuard, '/users')).toBe(true);
  });
});
