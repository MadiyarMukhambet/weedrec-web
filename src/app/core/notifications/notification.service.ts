import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api.config';
import { AppNotification } from '../../shared/models/notification';

/**
 * App-wide notification hub. Features call push(); the toolbar bell reads the list.
 * Features never import each other: they only talk through this service.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly snackBar = inject(MatSnackBar);

  private readonly _items = signal<AppNotification[]>([]);

  readonly items = this._items.asReadonly();
  readonly unreadCount = computed(() => this._items().filter((n) => !n.read).length);

  async load(): Promise<void> {
    const items = await firstValueFrom(
      this.http.get<AppNotification[]>(`${this.apiUrl}/notifications`),
    );
    this._items.set(items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }

  /** Shows a toast and stores the notification so it appears under the bell. */
  async push(message: string): Promise<void> {
    this.snackBar.open(message, 'OK', { duration: 3000 });
    const created = await firstValueFrom(
      this.http.post<AppNotification>(`${this.apiUrl}/notifications`, {
        message,
        read: false,
        createdAt: new Date().toISOString(),
      }),
    );
    this._items.update((items) => [created, ...items]);
  }

  async markAllRead(): Promise<void> {
    const unread = this._items().filter((n) => !n.read);
    await Promise.all(
      unread.map((n) =>
        firstValueFrom(this.http.patch(`${this.apiUrl}/notifications/${n.id}`, { read: true })),
      ),
    );
    this._items.update((items) => items.map((n) => ({ ...n, read: true })));
  }
}
