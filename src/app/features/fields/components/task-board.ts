import { Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatIconButton } from '@angular/material/button';
import { MatFormField } from '@angular/material/form-field';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { TASK_STATUSES, TaskStatus, TreatmentTask } from '../../../shared/models/treatment-task';
import { dueStatus, todayIso } from '../../../shared/utils/due-date';

/** Presenter: tasks grouped into status columns (kanban). Emits user actions upward. */
@Component({
  selector: 'app-task-board',
  imports: [
    DatePipe,
    MatCard,
    MatCardContent,
    MatIcon,
    MatIconButton,
    MatFormField,
    MatSelect,
    MatOption,
  ],
  templateUrl: './task-board.html',
  styleUrl: './task-board.scss',
})
export class TaskBoard {
  readonly tasks = input.required<TreatmentTask[]>();
  readonly statusChange = output<{ task: TreatmentTask; status: TaskStatus }>();
  readonly remove = output<TreatmentTask>();
  /** Permission check supplied by the container (the presenter knows nothing about roles). */
  readonly canDelete = input<(task: TreatmentTask) => boolean>(() => true);

  protected readonly statuses = TASK_STATUSES;

  /** Tasks grouped by status; each one carries its deadline status for styling. */
  protected readonly columns = computed(() => {
    const today = todayIso();
    return TASK_STATUSES.map((s) => ({
      ...s,
      tasks: this.tasks()
        .filter((t) => t.status === s.value)
        .map((t) => ({ task: t, due: dueStatus(t, today), canDelete: this.canDelete()(t) })),
    }));
  });

  protected readonly dueIcons = {
    overdue: 'warning',
    today: 'today',
    upcoming: 'event',
    done: 'event_available',
    none: '',
  };
}
