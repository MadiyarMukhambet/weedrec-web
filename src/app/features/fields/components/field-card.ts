import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import {
  MatCard,
  MatCardContent,
  MatCardHeader,
  MatCardSubtitle,
  MatCardTitle,
} from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { FieldSummary } from '../state/fields.store';
import { InfestationBadge } from '../../../shared/ui/infestation-badge';

/** Presenter: one field with its latest infestation level. */
@Component({
  selector: 'app-field-card',
  imports: [
    RouterLink,
    DecimalPipe,
    TitleCasePipe,
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatCardSubtitle,
    MatCardContent,
    MatIcon,
    InfestationBadge,
  ],
  template: `
    <a [routerLink]="[field().id]" class="link">
      <mat-card appearance="outlined" [class.alert]="field().level === 'high'">
        <mat-card-header>
          <mat-card-title>{{ field().name }}</mat-card-title>
          <mat-card-subtitle
            >{{ field().crop | titlecase }} · {{ field().areaHa }} ha</mat-card-subtitle
          >
        </mat-card-header>
        <mat-card-content>
          <div class="row">
            <app-infestation-badge [level]="field().level" />
            @if (field().latestDensity !== null) {
              <span class="density">{{ field().latestDensity | number: '1.1-1' }} plants/m²</span>
            }
          </div>
          <div class="meta">
            <span><mat-icon>photo_camera</mat-icon>{{ field().detectionCount }} scans</span>
            @if (field().unverifiedCount > 0) {
              <span class="pending"
                ><mat-icon>pending</mat-icon>{{ field().unverifiedCount }} to verify</span
              >
            }
          </div>
        </mat-card-content>
      </mat-card>
    </a>
  `,
  styles: `
    .link {
      text-decoration: none;
      color: inherit;
      display: block;
    }
    mat-card {
      height: 100%;
      transition: box-shadow 0.2s;
    }
    mat-card:hover {
      box-shadow: var(--mat-sys-level2);
    }
    mat-card.alert {
      border-color: var(--mat-sys-error);
    }
    mat-card-content {
      padding-top: 12px;
    }
    .row {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .density {
      font: var(--mat-sys-label-large);
    }
    .meta {
      display: flex;
      gap: 16px;
      margin-top: 12px;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .meta span {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .meta mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }
    .pending {
      color: var(--mat-sys-tertiary);
    }
  `,
})
export class FieldCard {
  readonly field = input.required<FieldSummary>();
}
