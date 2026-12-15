import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../core/api.config';
import { Field, NewField } from '../../../shared/models/field';
import { Weed } from '../../../shared/models/weed';
import { Detection } from '../../../shared/models/detection';
import { NewTreatmentTask, TreatmentTask } from '../../../shared/models/treatment-task';

/**
 * Data-access layer of the Fields feature: only HTTP calls, no state and no UI logic
 * (similar to a Repository in Spring).
 */
@Injectable()
export class FieldsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_URL);

  /** All fields, or only the fields of one owner. */
  getFields(ownerId?: string): Observable<Field[]> {
    const params: Record<string, string> = ownerId ? { ownerId } : {};
    return this.http.get<Field[]>(`${this.baseUrl}/fields`, { params });
  }

  createField(field: NewField, ownerId: string): Observable<Field> {
    return this.http.post<Field>(`${this.baseUrl}/fields`, { ...field, ownerId });
  }

  getWeeds(): Observable<Weed[]> {
    return this.http.get<Weed[]>(`${this.baseUrl}/weeds`);
  }

  /** Model results for the given fields (json-server `in` filter). */
  getDetections(fieldIds: string[]): Observable<Detection[]> {
    return this.http.get<Detection[]>(`${this.baseUrl}/detections`, {
      params: { 'fieldId:in': fieldIds.join(',') },
    });
  }

  verifyDetection(id: string): Observable<Detection> {
    return this.http.patch<Detection>(`${this.baseUrl}/detections/${id}`, { verified: true });
  }

  getTasks(fieldId: string): Observable<TreatmentTask[]> {
    return this.http.get<TreatmentTask[]>(`${this.baseUrl}/tasks`, { params: { fieldId } });
  }

  createTask(
    fieldId: string,
    task: NewTreatmentTask,
    createdBy: TreatmentTask['createdBy'],
  ): Observable<TreatmentTask> {
    return this.http.post<TreatmentTask>(`${this.baseUrl}/tasks`, {
      ...task,
      fieldId,
      status: 'todo',
      createdBy,
    });
  }

  updateTask(id: string, changes: Partial<TreatmentTask>): Observable<TreatmentTask> {
    return this.http.patch<TreatmentTask>(`${this.baseUrl}/tasks/${id}`, changes);
  }

  deleteTask(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/tasks/${id}`);
  }
}
