import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api.config';
import { AppNotification } from '../../shared/models/notification';
import { AuthService } from '../auth/auth.service';

/**
 * App-wide notification hub. Features call push() / send(); the toolbar bell reads the list.
 * Features never import each other: they only talk through this service.
 * Notifications are addressed: each user loads only their own.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly snackBar = inject(MatSnackBar);
  private readonly auth = inject(AuthService);

  private readonly _items = signal<AppNotification[]>([]);

  readonly items = this._items.asReadonly();
  readonly unreadCount = computed(() => this._items().filter((n) => !n.read).length);

  async load(): Promise<void> {
    const userId = this.auth.currentUser()?.id;
    this._items.set([]); // never show the previous user's notifications
    if (!userId) return;
    const items = await firstValueFrom(
      this.http.get<AppNotification[]>(`${this.apiUrl}/notifications`, { params: { userId } }),
    );
    this._items.set(items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }

  /** Feedback for the current user: a toast plus an entry under their bell. */
  async push(message: string): Promise<void> {
    this.snackBar.open(message, 'OK', { duration: 3000 });
    const userId = this.auth.currentUser()?.id;
    if (!userId) return;
    const created = await this.store(userId, message);
    this._items.update((items) => [created, ...items]);
  }

  /** Notifies ANOTHER user (e.g. the farmer who owns the field). Nothing changes on this screen. */
  async send(userId: string, message: string): Promise<void> {
    if (userId === this.auth.currentUser()?.id) return; // no need to notify yourself twice
    await this.store(userId, message);
  }

  private store(userId: string, message: string): Promise<AppNotification> {
    return firstValueFrom(
      this.http.post<AppNotification>(`${this.apiUrl}/notifications`, {
        userId,
        message,
        read: false,
        createdAt: new Date().toISOString(),
      }),
    );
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
