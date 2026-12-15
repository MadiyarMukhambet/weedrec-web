import { Component, inject, output } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { MatButton } from '@angular/material/button';
import { CROPS, NewField } from '../../../shared/models/field';

/** Presenter: new-field form. Emits the values or a cancel event; does no HTTP itself. */
@Component({
  selector: 'app-field-form',
  imports: [
    TitleCasePipe,
    ReactiveFormsModule,
    MatCard,
    MatCardContent,
    MatFormField,
    MatLabel,
    MatError,
    MatSuffix,
    MatInput,
    MatSelect,
    MatOption,
    MatButton,
  ],
  template: `
    <mat-card appearance="outlined">
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="submit()" class="form">
          <mat-form-field>
            <mat-label>Field name</mat-label>
            <input matInput formControlName="name" maxlength="40" />
            @if (form.controls.name.hasError('required')) {
              <mat-error>Name is required</mat-error>
            } @else if (form.controls.name.hasError('minlength')) {
              <mat-error>At least 2 characters</mat-error>
            }
          </mat-form-field>
          <div class="pair">
            <mat-form-field>
              <mat-label>Crop</mat-label>
              <mat-select formControlName="crop">
                @for (c of crops; track c) {
                  <mat-option [value]="c">{{ c | titlecase }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Area</mat-label>
              <input matInput type="number" formControlName="areaHa" min="0.1" />
              <span matTextSuffix>ha</span>
              @if (form.controls.areaHa.invalid) {
                <mat-error>Enter an area greater than 0</mat-error>
              }
            </mat-form-field>
          </div>
          <div class="actions">
            <button mat-button type="button" (click)="cancel.emit()">Cancel</button>
            <button mat-flat-button type="submit" [disabled]="form.invalid">Add field</button>
          </div>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding-top: 8px;
    }
    .pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
  `,
})
export class FieldForm {
  readonly create = output<NewField>();
  readonly cancel = output<void>();
  protected readonly crops = CROPS;

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    crop: ['wheat'],
    areaHa: [50, [Validators.required, Validators.min(0.1)]],
  });

  protected submit(): void {
    if (this.form.invalid) return;
    const { name, crop, areaHa } = this.form.getRawValue();
    this.create.emit({ name: name.trim(), crop, areaHa: Number(areaHa) });
  }
}
