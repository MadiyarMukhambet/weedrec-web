import { Component, OnInit, inject } from '@angular/core';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatIcon } from '@angular/material/icon';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { WeedTypeFilter, WeedsStore } from '../state/weeds.store';
import { WeedCard } from '../components/weed-card';
import { Spinner } from '../../../shared/ui/spinner';
import { ErrorMessage } from '../../../shared/ui/error-message';

/** Container: searchable catalogue of the species the model recognises. */
@Component({
  selector: 'app-weed-guide-page',
  imports: [
    MatFormField,
    MatLabel,
    MatPrefix,
    MatInput,
    MatIcon,
    MatButtonToggleGroup,
    MatButtonToggle,
    WeedCard,
    Spinner,
    ErrorMessage,
  ],
  template: `
    <h1>Weed guide</h1>
    <p class="hint">
      Species recognised by the model: how to identify them and how to control them.
    </p>

    <div class="filters">
      <mat-form-field class="search" subscriptSizing="dynamic">
        <mat-label>Search by name or feature</mat-label>
        <mat-icon matPrefix>search</mat-icon>
        <input
          matInput
          [value]="store.query()"
          (input)="store.setQuery($any($event.target).value)"
          placeholder="e.g. thistle, milky sap, awns"
        />
      </mat-form-field>
      <mat-button-toggle-group
        [value]="store.type()"
        (change)="store.setType($event.value)"
        aria-label="Weed type"
      >
        @for (t of types; track t.value) {
          <mat-button-toggle [value]="t.value">{{ t.label }}</mat-button-toggle>
        }
      </mat-button-toggle-group>
    </div>

    @switch (store.weeds().status) {
      @case ('loading') {
        <app-spinner />
      }
      @case ('error') {
        <app-error-message message="Could not load the weed guide" (retry)="store.load()" />
      }
      @case ('success') {
        <div class="grid">
          @for (weed of store.filtered(); track weed.id) {
            <app-weed-card [weed]="weed" />
          } @empty {
            <p>No species match the search.</p>
          }
        </div>
      }
    }
  `,
  styles: `
    .hint {
      margin-top: -8px;
      color: var(--mat-sys-on-surface-variant);
    }
    .filters {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 16px;
      margin-bottom: 16px;
    }
    .search {
      flex: 1;
      min-width: 260px;
      max-width: 420px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 16px;
    }
  `,
})
export class WeedGuidePage implements OnInit {
  protected readonly store = inject(WeedsStore);
  protected readonly types: { value: WeedTypeFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'monocot', label: 'Grasses' },
    { value: 'dicot', label: 'Broadleaf' },
  ];

  ngOnInit(): void {
    this.store.load();
  }
}
