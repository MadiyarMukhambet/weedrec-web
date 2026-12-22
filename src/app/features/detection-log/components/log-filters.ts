import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatIcon } from '@angular/material/icon';
import { Field } from '../../../shared/models/field';
import { Weed } from '../../../shared/models/weed';
import { LogQuery } from '../state/log-rows';

/** Presenter: search box and filters of the detection log. Emits changes, keeps no state. */
@Component({
  selector: 'app-log-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatFormField,
    MatLabel,
    MatPrefix,
    MatInput,
    MatSelect,
    MatOption,
    MatCheckbox,
    MatIcon,
  ],
  template: `
    <mat-form-field class="search" subscriptSizing="dynamic">
      <mat-label>Search species or field</mat-label>
      <mat-icon matPrefix>search</mat-icon>
      <!-- Every keystroke updates the box at once; the store filters the table after a pause. -->
      <input
        matInput
        [value]="query().text"
        (input)="textChange.emit($any($event.target).value)"
        placeholder="e.g. wild oat, Plot G-07"
      />
    </mat-form-field>

    <mat-form-field subscriptSizing="dynamic">
      <mat-label>Field</mat-label>
      <mat-select [value]="query().fieldId" (valueChange)="filterChange.emit({ fieldId: $event })">
        <mat-option [value]="null">All fields</mat-option>
        @for (f of fields(); track f.id) {
          <mat-option [value]="f.id">{{ f.name }}</mat-option>
        }
      </mat-select>
    </mat-form-field>

    <mat-form-field subscriptSizing="dynamic">
      <mat-label>Species</mat-label>
      <mat-select [value]="query().weedId" (valueChange)="filterChange.emit({ weedId: $event })">
        <mat-option [value]="null">All species</mat-option>
        @for (w of weeds(); track w.id) {
          <mat-option [value]="w.id">{{ w.name }}</mat-option>
        }
      </mat-select>
    </mat-form-field>

    <mat-checkbox
      [checked]="query().onlyAboveThreshold"
      (change)="filterChange.emit({ onlyAboveThreshold: $event.checked })"
    >
      Above threshold
    </mat-checkbox>
    <mat-checkbox
      [checked]="query().onlyUnverified"
      (change)="filterChange.emit({ onlyUnverified: $event.checked })"
    >
      Unverified
    </mat-checkbox>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
    }
    .search {
      flex: 1 1 260px;
    }
  `,
})
export class LogFilters {
  readonly query = input.required<LogQuery>();
  readonly fields = input.required<Field[]>();
  readonly weeds = input.required<Weed[]>();
  readonly textChange = output<string>();
  readonly filterChange = output<Partial<Omit<LogQuery, 'sort'>>>();
}
