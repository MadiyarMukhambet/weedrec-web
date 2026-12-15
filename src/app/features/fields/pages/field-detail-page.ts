import { Component, OnInit, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TitleCasePipe } from '@angular/common';
import { MatIcon } from '@angular/material/icon';
import { MatIconButton } from '@angular/material/button';
import { MatProgressBar } from '@angular/material/progress-bar';
import { FieldsStore } from '../state/fields.store';
import { TreatmentTask } from '../../../shared/models/treatment-task';
import { DetectionList } from '../components/detection-list';
import { TaskBoard } from '../components/task-board';
import { TaskForm } from '../components/task-form';
import { TreatmentSuggestions } from '../components/treatment-suggestions';
import { InfestationBadge } from '../../../shared/ui/infestation-badge';
import { Spinner } from '../../../shared/ui/spinner';
import { ErrorMessage } from '../../../shared/ui/error-message';

/** Container: one field — model detections and the treatment plan. */
@Component({
  selector: 'app-field-detail-page',
  imports: [
    RouterLink,
    TitleCasePipe,
    MatIcon,
    MatIconButton,
    MatProgressBar,
    DetectionList,
    TaskBoard,
    TaskForm,
    TreatmentSuggestions,
    InfestationBadge,
    Spinner,
    ErrorMessage,
  ],
  template: `
    <div class="header">
      <a mat-icon-button routerLink=".." aria-label="Back to fields"
        ><mat-icon>arrow_back</mat-icon></a
      >
      @if (store.selectedField(); as field) {
        <div>
          <h1>{{ field.name }}</h1>
          <p class="description">{{ field.crop | titlecase }} · {{ field.areaHa }} ha</p>
        </div>
        <app-infestation-badge [level]="field.level" />
      } @else {
        <h1>Field</h1>
      }
    </div>

    <div class="progress">
      @if (store.saving()) {
        <mat-progress-bar mode="indeterminate" />
      }
    </div>

    <h2>Weed detections</h2>
    @switch (store.overview().status) {
      @case ('loading') {
        <app-spinner />
      }
      @case ('error') {
        <app-error-message message="Could not load detections" (retry)="store.loadFields()" />
      }
      @case ('success') {
        <app-detection-list
          [detections]="store.selectedDetections()"
          [weeds]="store.weedsById()"
          [canVerify]="store.canVerify()"
          (verify)="store.verifyDetection($event)"
        />
      }
    }

    <h2>Treatment plan</h2>
    @if (store.overview().status === 'success' && store.tasks().status === 'success') {
      <app-treatment-suggestions
        [suggestions]="store.suggestions()"
        (plan)="store.planSuggestion($event)"
      />
    }
    <app-task-form (create)="store.addTask($event)" />
    @switch (store.tasks().status) {
      @case ('loading') {
        <app-spinner />
      }
      @case ('error') {
        <app-error-message message="Could not load treatments" (retry)="store.loadTasks()" />
      }
      @case ('success') {
        <app-task-board
          [tasks]="taskList()"
          [canDelete]="canDelete"
          (statusChange)="store.changeStatus($event.task, $event.status)"
          (remove)="store.deleteTask($event)"
        />
      }
    }
  `,
  styles: `
    .header {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    h1 {
      margin: 0;
    }
    h2 {
      margin: 16px 0 12px;
    }
    .progress {
      height: 4px;
      margin: 8px 0;
    }
    .description {
      margin: 0;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class FieldDetailPage implements OnInit {
  protected readonly store = inject(FieldsStore);

  /** Route param :id, bound automatically by withComponentInputBinding(). */
  readonly id = input.required<string>();

  /** Arrow function keeps `this` bound when the board calls it. */
  protected readonly canDelete = (task: TreatmentTask) => this.store.canDelete(task);

  protected readonly taskList = computed(() => {
    const state = this.store.tasks();
    return state.status === 'success' ? state.data : [];
  });

  ngOnInit(): void {
    this.store.openField(this.id());
  }
}
