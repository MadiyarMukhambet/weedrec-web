import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { vi } from 'vitest';
import { NotificationService } from './notification.service';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../api.config';

describe('NotificationService', () => {
  let service: NotificationService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api' },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        { provide: AuthService, useValue: { currentUser: signal({ id: 'u2' }) } },
      ],
    });
    service = TestBed.inject(NotificationService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads only the notifications addressed to the current user', async () => {
    const done = service.load();
    http.expectOne('/api/notifications?userId=u2').flush([]);
    await done;
    expect(service.items()).toEqual([]);
  });

  it('sends a notification to another user without showing it here', async () => {
    const done = service.send('u1', 'Hello agronomist');
    const req = http.expectOne('/api/notifications');
    expect(req.request.body).toMatchObject({ userId: 'u1', message: 'Hello agronomist' });
    req.flush({ ...req.request.body, id: 'n1' });
    await done;
    expect(service.items()).toEqual([]);
  });

  it('does not send a notification to yourself', async () => {
    await service.send('u2', 'Me');
    http.expectNone('/api/notifications');
  });
});
