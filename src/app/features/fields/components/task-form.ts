import { Component, inject, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';
import { MatOption, provideNativeDateAdapter } from '@angular/material/core';
import { MatButton } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import {
  NewTreatmentTask,
  TASK_PRIORITIES,
  TaskPriority,
} from '../../../shared/models/treatment-task';
import { toIsoDate } from '../../../shared/utils/due-date';

/** Presenter: collects input and emits it; the page decides what to do with it. */
@Component({
  selector: 'app-task-form',
  imports: [
    ReactiveFormsModule,
    MatFormField,
    MatLabel,
    MatSuffix,
    MatInput,
    MatSelect,
    MatOption,
    MatButton,
    MatDatepickerModule,
  ],
  providers: [provideNativeDateAdapter()],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="form">
      <mat-form-field class="title">
        <mat-label>New treatment</mat-label>
        <input matInput formControlName="title" maxlength="100" />
      </mat-form-field>
      <mat-form-field class="priority">
        <mat-label>Priority</mat-label>
        <mat-select formControlName="priority">
          @for (p of priorities; track p) {
            <mat-option [value]="p">{{ p }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field class="due">
        <mat-label>Due date</mat-label>
        <input matInput [matDatepicker]="picker" formControlName="dueDate" />
        <mat-datepicker-toggle matIconSuffix [for]="picker" />
        <mat-datepicker #picker />
      </mat-form-field>
      <button mat-flat-button type="submit" [disabled]="form.invalid">Add</button>
    </form>
  `,
  styles: `
    .form {
      display: flex;
      gap: 12px;
      align-items: baseline;
      flex-wrap: wrap;
    }
    .title {
      flex: 1;
      min-width: 200px;
    }
    .priority {
      width: 140px;
    }
    .due {
      width: 170px;
    }
  `,
})
export class TaskForm {
  readonly create = output<NewTreatmentTask>();
  protected readonly priorities = TASK_PRIORITIES;

  protected readonly form = inject(NonNullableFormBuilder).group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    priority: ['medium' as TaskPriority],
    dueDate: [null as Date | null],
  });

  protected submit(): void {
    if (this.form.invalid) return;
    const { title, priority, dueDate } = this.form.getRawValue();
    this.create.emit({
      title: title.trim(),
      priority,
      ...(dueDate ? { dueDate: toIsoDate(dueDate) } : {}),
    });
    this.form.reset({ title: '', priority: 'medium', dueDate: null });
  }
}
