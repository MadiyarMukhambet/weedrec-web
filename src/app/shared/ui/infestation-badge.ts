import { Component, input } from '@angular/core';
import { InfestationLevel } from '../utils/infestation';

/** Presenter: coloured label for an infestation level. */
@Component({
  selector: 'app-infestation-badge',
  template: `<span class="badge" [class]="level()">{{ labels[level()] }}</span>`,
  styles: `
    .badge {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 10px;
      font: var(--mat-sys-label-medium);
      white-space: nowrap;
    }
    .none {
      background: var(--mat-sys-surface-container-highest);
      color: var(--mat-sys-on-surface-variant);
    }
    .low {
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
    }
    .medium {
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
    }
    .high {
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
      font-weight: 600;
    }
  `,
})
export class InfestationBadge {
  readonly level = input.required<InfestationLevel>();
  protected readonly labels: Record<InfestationLevel, string> = {
    none: 'No scans',
    low: 'Low',
    medium: 'Medium',
    high: 'High',
  };
}
