import { Component, input } from '@angular/core';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';

/** Presenter: one KPI tile (icon, big number, caption). */
@Component({
  selector: 'app-stat-card',
  imports: [MatCard, MatCardContent, MatIcon],
  template: `
    <mat-card appearance="outlined" [class.danger]="tone() === 'danger'">
      <mat-card-content class="content">
        <mat-icon class="icon">{{ icon() }}</mat-icon>
        <div>
          <div class="value">{{ value() }}</div>
          <div class="label">{{ label() }}</div>
        </div>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .content {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .icon {
      color: var(--mat-sys-primary);
      transform: scale(1.4);
    }
    .value {
      font: var(--mat-sys-headline-medium);
      font-variant-numeric: tabular-nums;
    }
    .label {
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-on-surface-variant);
    }
    .danger {
      border-color: var(--mat-sys-error);
      background: var(--mat-sys-error-container);
    }
    .danger .icon,
    .danger .value {
      color: var(--mat-sys-on-error-container);
    }
  `,
})
export class StatCard {
  readonly icon = input.required<string>();
  readonly value = input.required<string | number>();
  readonly label = input.required<string>();
  /** 'danger' highlights the tile, e.g. when there are overdue tasks. */
  readonly tone = input<'default' | 'danger'>('default');
}
