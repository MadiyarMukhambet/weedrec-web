import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, of, switchMap } from 'rxjs';
import { API_URL } from '../../../core/api.config';
import { Field } from '../../../shared/models/field';
import { Weed } from '../../../shared/models/weed';
import { Detection } from '../../../shared/models/detection';
import { TreatmentTask } from '../../../shared/models/treatment-task';

export interface DashboardData {
  fields: Field[];
  detections: Detection[];
  weeds: Weed[];
  tasks: TreatmentTask[];
}

/** Data access for the dashboard. Independent from the Fields feature on purpose. */
@Injectable()
export class DashboardApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_URL);

  /**
   * Loads the visible fields first, then their detections and treatments plus the weed
   * catalogue in parallel (forkJoin completes when all responses arrive).
   * ownerId = undefined means "all fields" (agronomist).
   */
  load(ownerId?: string): Observable<DashboardData> {
    const params: Record<string, string> = ownerId ? { ownerId } : {};
    return this.http.get<Field[]>(`${this.baseUrl}/fields`, { params }).pipe(
      switchMap((fields) => {
        const byFields = { 'fieldId:in': fields.map((f) => f.id).join(',') };
        return forkJoin({
          fields: of(fields),
          detections: fields.length
            ? this.http.get<Detection[]>(`${this.baseUrl}/detections`, { params: byFields })
            : of([]),
          weeds: this.http.get<Weed[]>(`${this.baseUrl}/weeds`),
          tasks: fields.length
            ? this.http.get<TreatmentTask[]>(`${this.baseUrl}/tasks`, { params: byFields })
            : of([]),
        });
      }),
    );
  }
}
