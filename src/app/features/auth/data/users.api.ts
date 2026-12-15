import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from '../../../core/api.config';
import { User } from '../../../shared/models/user';

/** Data access for user management (agronomists only). Never exposes passwords. */
@Injectable()
export class UsersApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_URL);

  getUsers(): Observable<User[]> {
    return this.http
      .get<(User & { password?: string })[]>(`${this.baseUrl}/users`)
      .pipe(map((users) => users.map(({ password: _, ...user }) => user)));
  }
}
