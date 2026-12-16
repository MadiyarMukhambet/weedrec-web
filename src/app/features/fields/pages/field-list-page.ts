import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { FieldsStore } from '../state/fields.store';
import { FieldCard } from '../components/field-card';
import { FieldForm } from '../components/field-form';
import { NewField } from '../../../shared/models/field';
import { Spinner } from '../../../shared/ui/spinner';
import { ErrorMessage } from '../../../shared/ui/error-message';

/** Container: connects the store to presenters. */
@Component({
  selector: 'app-field-list-page',
  imports: [MatButton, MatIcon, FieldCard, FieldForm, Spinner, ErrorMessage],
  template: `
    <div class="header">
      <div>
        <h1>Fields</h1>
        <p class="hint">
          {{ store.canVerify() ? 'All fields in the region' : 'Your fields' }} · infestation by the
          latest scan
        </p>
      </div>
      @if (!store.canCreateFields()) {
        <span class="hint">Fields are registered by farmers</span>
      } @else if (!showForm()) {
        <button mat-flat-button (click)="showForm.set(true)">
          <mat-icon>add</mat-icon> New field
        </button>
      }
    </div>

    @if (showForm()) {
      <app-field-form class="form" (create)="create($event)" (cancel)="showForm.set(false)" />
    }

    @switch (store.overview().status) {
      @case ('loading') {
        <app-spinner />
      }
      @case ('error') {
        <app-error-message message="Could not load fields" (retry)="store.loadFields()" />
      }
      @case ('success') {
        <div class="grid">
          @for (field of store.fieldSummaries(); track field.id) {
            <app-field-card [field]="field" />
          } @empty {
            <p>No fields yet.</p>
          }
        </div>
      }
    }
  `,
  styles: `
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    h1 {
      margin-bottom: 0;
    }
    .hint {
      margin-top: 4px;
      color: var(--mat-sys-on-surface-variant);
    }
    .form {
      display: block;
      max-width: 480px;
      margin-bottom: 16px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 16px;
    }
  `,
})
export class FieldListPage implements OnInit {
  protected readonly store = inject(FieldsStore);

  /** Local UI state stays in the component; shared data stays in the store. */
  protected readonly showForm = signal(false);

  ngOnInit(): void {
    this.store.loadFields();
  }

  protected async create(field: NewField): Promise<void> {
    await this.store.addField(field);
    this.showForm.set(false);
  }
}
