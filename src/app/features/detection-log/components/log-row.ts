import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { MatIcon } from '@angular/material/icon';
import { LogRow as Row } from '../state/log-rows';

/** Row height in px; the virtual scroll relies on every row having exactly this height. */
export const ROW_HEIGHT = 48;

/** Density (plants/m²) that fills the whole bar; higher values are capped. */
const MAX_DENSITY = 40;

/** Presenter: one row of the detection log (one species on one scan). */
@Component({
  selector: 'app-log-row',
  imports: [DatePipe, DecimalPipe, PercentPipe, MatIcon],
  // Checked only when its inputs change or a signal it reads changes: hovering one row
  // re-checks that row and the old one, not all ~5000.
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'row',
    '[style.height.px]': 'rowHeight',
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
    <span role="cell" class="num" [class.low-confidence]="lowConfidence()">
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

  protected readonly rowHeight = ROW_HEIGHT;

  protected readonly lowConfidence = computed(() => this.row().confidence < 0.75);
  protected readonly barWidth = computed(() =>
    Math.min(100, (this.row().density / MAX_DENSITY) * 100),
  );
}
