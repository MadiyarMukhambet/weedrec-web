import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, of, switchMap } from 'rxjs';
import { API_URL } from '../../../core/api.config';
import { Field } from '../../../shared/models/field';
import { Weed } from '../../../shared/models/weed';
import { Detection } from '../../../shared/models/detection';
import { LogSource } from '../state/log-rows';

/** Data access for the detection log: only HTTP calls, independent from other features. */
@Injectable()
export class DetectionLogApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_URL);

  /**
   * Visible fields first, then their detections and the weed catalogue in parallel.
   * ownerId = undefined means "all fields" (agronomist).
   */
  load(ownerId?: string): Observable<LogSource> {
    const params: Record<string, string> = ownerId ? { ownerId } : {};
    return this.http.get<Field[]>(`${this.baseUrl}/fields`, { params }).pipe(
      switchMap((fields) =>
        forkJoin({
          fields: of(fields),
          detections: fields.length
            ? this.http.get<Detection[]>(`${this.baseUrl}/detections`, {
                params: { 'fieldId:in': fields.map((f) => f.id).join(',') },
              })
            : of([]),
          weeds: this.http.get<Weed[]>(`${this.baseUrl}/weeds`),
        }),
      ),
    );
  }
}
