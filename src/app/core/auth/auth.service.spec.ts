import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const agronomist = {
    id: 'u1',
    name: 'Aigerim',
    email: 'agronomist@weedrec.kz',
    role: 'agronomist',
    password: 'agronomist',
  };

  it('logs in with correct credentials and hides the password', async () => {
    const result = service.login('agronomist@weedrec.kz', 'agronomist');
    http
      .expectOne(
        (r) => r.url.endsWith('/users') && r.params.get('email') === 'agronomist@weedrec.kz',
      )
      .flush([agronomist]);
    await result;

    expect(service.isLoggedIn()).toBe(true);
    expect(service.isAgronomist()).toBe(true);
    expect(service.currentUser()).not.toHaveProperty('password');
    expect(localStorage.getItem('pm-app.user')).not.toContain('password');
  });

  it('marks a farmer as not agronomist', async () => {
    const farmer = {
      id: 'u2',
      name: 'Maria',
      email: 'farmer@weedrec.kz',
      role: 'farmer',
      password: 'farmer',
    };
    const result = service.login('farmer@weedrec.kz', 'farmer');
    http.expectOne(() => true).flush([farmer]);
    await result;

    expect(service.isLoggedIn()).toBe(true);
    expect(service.isAgronomist()).toBe(false);
  });

  it('rejects a wrong password', async () => {
    const result = service.login('agronomist@weedrec.kz', 'nope');
    http.expectOne(() => true).flush([agronomist]);

    await expect(result).rejects.toThrow('Invalid email or password');
    expect(service.isLoggedIn()).toBe(false);
  });

  it('updates the profile name everywhere', async () => {
    const login = service.login('agronomist@weedrec.kz', 'agronomist');
    http.expectOne(() => true).flush([agronomist]);
    await login;

    const update = service.updateProfile({ name: 'Alice' });
    const req = http.expectOne((r) => r.method === 'PATCH' && r.url.endsWith('/users/u1'));
    expect(req.request.body).toEqual({ name: 'Alice' });
    req.flush({ ...agronomist, name: 'Alice' });
    await update;

    expect(service.currentUser()?.name).toBe('Alice');
    expect(service.currentUser()).not.toHaveProperty('password');
    expect(localStorage.getItem('pm-app.user')).toContain('Alice');
  });

  it('logs out', async () => {
    const result = service.login('agronomist@weedrec.kz', 'agronomist');
    http.expectOne(() => true).flush([agronomist]);
    await result;

    service.logout();
    expect(service.currentUser()).toBeNull();
    expect(localStorage.getItem('pm-app.user')).toBeNull();
  });
});
