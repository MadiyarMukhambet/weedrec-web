import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { MatIcon } from '@angular/material/icon';
import { LogRow as Row } from '../state/log-rows';

/** Density (plants/m²) that fills the whole bar; higher values are capped. */
const MAX_DENSITY = 40;

/** Presenter: one row of the detection log (one species on one scan). */
@Component({
  selector: 'app-log-row',
  imports: [DatePipe, DecimalPipe, PercentPipe, MatIcon],
  // PERF-BASELINE: checked on every change detection pass of the whole app
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    role: 'row',
    '[class.highlighted]': 'highlighted()',
    '(mouseenter)': 'hovered.emit(row().id)',
    '(mouseleave)': 'hovered.emit(null)',
  },
  template: `
    <span role="cell">{{ row().detectedAt | date: 'MMM d, HH:mm' }}</span>
    <span role="cell" class="field">{{ row().fieldName }}</span>
    <span role="cell" class="species">
      {{ row().weedName }} <i>{{ row().latinName }}</i>
    </span>
    <!-- PERF-BASELINE: methods called from the template on every check -->
    <span role="cell" class="num" [class]="confidenceClass()">
      {{ row().confidence | percent }}
    </span>
    <span role="cell" class="density" [class.above]="row().aboveThreshold">
      <span class="bar" [style.width.%]="barWidth()"></span>
      {{ row().density | number: '1.1-1' }}
    </span>
    <span role="cell" class="status">
      @if (row().verified) {
        <mat-icon class="verified" aria-label="Verified">verified</mat-icon>
      } @else {
        <mat-icon class="pending" aria-label="Awaiting verification">pending</mat-icon>
      }
    </span>
  `,
  styleUrl: './log-row.scss',
})
export class LogRow {
  readonly row = input.required<Row>();
  readonly highlighted = input(false);
  readonly hovered = output<string | null>();

  protected confidenceClass(): string {
    return this.row().confidence < 0.75 ? 'low-confidence' : '';
  }

  protected barWidth(): number {
    return Math.min(100, (this.row().density / MAX_DENSITY) * 100);
  }
}
