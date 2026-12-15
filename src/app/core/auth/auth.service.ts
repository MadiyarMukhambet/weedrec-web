import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api.config';
import { User } from '../../shared/models/user';

/** Shape of a user record in the mock API (it also stores the password). */
type UserRecord = User & { password: string };

const STORAGE_KEY = 'pm-app.user';

/**
 * Holds the current user and handles login / logout.
 * Singleton for the whole app (providedIn: 'root').
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  /** Writable state is private: only this service can change it. */
  private readonly _currentUser = signal<User | null>(this.loadFromStorage());

  /** Public read-only views for components, guards and interceptors. */
  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoggedIn = computed(() => this._currentUser() !== null);
  readonly isAgronomist = computed(() => this._currentUser()?.role === 'agronomist');

  async login(email: string, password: string): Promise<void> {
    const users = await firstValueFrom(
      this.http.get<UserRecord[]>(`${this.apiUrl}/users`, { params: { email } }),
    );

    const record = users[0];
    if (!record || record.password !== password) {
      throw new Error('Invalid email or password');
    }

    this.setUser(record);
  }

  /** Updates the current user's editable profile fields on the server and in the app. */
  async updateProfile(changes: Pick<User, 'name'>): Promise<void> {
    const user = this._currentUser();
    if (!user) throw new Error('Not signed in');

    const record = await firstValueFrom(
      this.http.patch<UserRecord>(`${this.apiUrl}/users/${user.id}`, changes),
    );
    // Every component that reads currentUser() (e.g. the toolbar) updates automatically.
    this.setUser(record);
  }

  logout(): void {
    this._currentUser.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  /** Strips the password before keeping the user anywhere in the app. */
  private setUser(record: UserRecord): void {
    const { password: _, ...user } = record;
    this._currentUser.set(user);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  }

  /** Restores the session after a page reload. */
  private loadFromStorage(): User | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }
}
