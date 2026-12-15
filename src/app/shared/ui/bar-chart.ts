import { Component, computed, input } from '@angular/core';

export interface BarChartItem {
  label: string;
  value: number;
  /** Any CSS color, e.g. a Material system variable. */
  color: string;
}

/**
 * Reusable horizontal bar chart built with plain CSS (no chart library).
 * Pure presenter: give it items, it draws bars proportional to the largest value.
 */
@Component({
  selector: 'app-bar-chart',
  template: `
    <div class="chart" role="img" [attr.aria-label]="ariaLabel()">
      @for (item of bars(); track item.label) {
        <div class="row">
          <span class="label">{{ item.label }}</span>
          <div class="track">
            <div class="bar" [style.width.%]="item.percent" [style.background]="item.color"></div>
          </div>
          <span class="value">{{ item.value }}</span>
        </div>
      }
    </div>
  `,
  styles: `
    .chart {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .row {
      display: grid;
      grid-template-columns: 120px 1fr 44px;
      align-items: center;
      gap: 12px;
    }
    .label {
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-on-surface-variant);
    }
    .track {
      height: 16px;
      background: var(--mat-sys-surface-container-highest);
      border-radius: 8px;
      overflow: hidden;
    }
    .bar {
      height: 100%;
      border-radius: 8px;
      transition: width 0.4s ease;
    }
    .value {
      font: var(--mat-sys-label-large);
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class BarChart {
  readonly items = input.required<BarChartItem[]>();

  protected readonly bars = computed(() => {
    const max = Math.max(1, ...this.items().map((i) => i.value));
    return this.items().map((i) => ({ ...i, percent: (i.value / max) * 100 }));
  });

  protected readonly ariaLabel = computed(() =>
    this.items()
      .map((i) => `${i.label}: ${i.value}`)
      .join(', '),
  );
}
