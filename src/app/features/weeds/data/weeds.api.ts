import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../core/api.config';
import { Weed } from '../../../shared/models/weed';

/** Data access for the weed reference catalogue (read-only). */
@Injectable()
export class WeedsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_URL);

  getWeeds(): Observable<Weed[]> {
    return this.http.get<Weed[]>(`${this.baseUrl}/weeds`);
  }
}
