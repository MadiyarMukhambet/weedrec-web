import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  const snackBar = { open: vi.fn() };

  beforeEach(() => {
    snackBar.open.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: MatSnackBar, useValue: snackBar },
      ],
    });
  });

  it('shows a message and re-throws the error so the store can show its error state', async () => {
    const request = firstValueFrom(TestBed.inject(HttpClient).get('/api/fields'));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/fields')
      .flush(null, { status: 500, statusText: 'Server Error' });

    await expect(request).rejects.toMatchObject({ status: 500 });
    await vi.waitFor(() =>
      expect(snackBar.open).toHaveBeenCalledWith('Error 500: Server Error', 'OK', {
        duration: 4000,
      }),
    );
  });

  it('explains when the API is not running', async () => {
    const request = firstValueFrom(TestBed.inject(HttpClient).get('/api/fields'));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/fields')
      .error(new ProgressEvent('error'), { status: 0 });

    await expect(request).rejects.toBeTruthy();
    await vi.waitFor(() =>
      expect(snackBar.open).toHaveBeenCalledWith(
        'Server unavailable. Is `npm run api` running?',
        'OK',
        { duration: 4000 },
      ),
    );
  });
});
