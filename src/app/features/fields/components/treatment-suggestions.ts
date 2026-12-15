import { Component, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { TreatmentSuggestion } from '../../../shared/utils/recommendation';

/** Presenter: treatments proposed from the latest scan; emits "plan" to add one to the board. */
@Component({
  selector: 'app-treatment-suggestions',
  imports: [DecimalPipe, RouterLink, MatCard, MatCardContent, MatButton, MatIcon],
  template: `
    <mat-card appearance="outlined" class="card">
      <mat-card-content>
        <div class="title"><mat-icon>tips_and_updates</mat-icon> Recommended treatments</div>
        @for (s of suggestions(); track s.weed.id) {
          <div class="row">
            <div class="text">
              <div>
                <strong>{{ s.method.action }}</strong> against
                <a [routerLink]="['/weeds', s.weed.id]">{{ s.weed.name }}</a>
                <span class="chip" [class.high]="s.priority === 'high'"
                  >{{ s.ratio | number: '1.1-1' }}× threshold</span
                >
              </div>
              <div class="muted">
                {{ s.density | number: '1.1-1' }} plants/m² (threshold {{ s.weed.threshold }}) ·
                {{ s.method.details }} · {{ s.method.timing }}
              </div>
            </div>
            <button mat-stroked-button (click)="plan.emit(s)">
              <mat-icon>add_task</mat-icon> Add to plan
            </button>
          </div>
        } @empty {
          <p class="muted">No species above the economic threshold — no treatment needed now.</p>
        }
        <p class="disclaimer">
          Reference recommendations. Always check the product label and local registration.
        </p>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .card {
      margin-bottom: 12px;
      border-color: var(--mat-sys-primary);
    }
    .title {
      display: flex;
      align-items: center;
      gap: 8px;
      font: var(--mat-sys-title-small);
      color: var(--mat-sys-primary);
      margin-bottom: 8px;
    }
    .row {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 8px 0;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    .text {
      flex: 1;
      min-width: 0;
    }
    .muted {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
      margin-top: 2px;
    }
    .chip {
      margin-left: 8px;
      padding: 1px 8px;
      border-radius: 8px;
      font: var(--mat-sys-label-small);
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
    }
    .chip.high {
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    .disclaimer {
      margin: 8px 0 0;
      font: var(--mat-sys-body-small);
      font-style: italic;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class TreatmentSuggestions {
  readonly suggestions = input.required<TreatmentSuggestion[]>();
  readonly plan = output<TreatmentSuggestion>();
}
