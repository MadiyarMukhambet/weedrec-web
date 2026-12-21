import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { DetectionLogStore } from '../state/detection-log.store';
import {
  LogRow as Row,
  LogSortKey,
  LogSource,
  LogSummary,
  applyQuery,
  summarize,
} from '../state/log-rows';
import { LogFilters } from '../components/log-filters';
import { LogRow } from '../components/log-row';
import { BarChart } from '../../../shared/ui/bar-chart';
import { Spinner } from '../../../shared/ui/spinner';
import { ErrorMessage } from '../../../shared/ui/error-message';
import { Field } from '../../../shared/models/field';
import { Weed } from '../../../shared/models/weed';

const EMPTY: LogSource = { fields: [], detections: [], weeds: [] };

/**
 * Container: every species the model found on every scan, as one searchable table.
 *
 * This is the BASELINE version for the performance assignment: the anti-patterns marked
 * PERF-BASELINE are intentional and are removed one by one in the optimisation commits.
 */
@Component({
  selector: 'app-detection-log-page',
  imports: [
    DatePipe,
    DecimalPipe,
    PercentPipe,
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatCardContent,
    MatIcon,
    LogFilters,
    LogRow,
    BarChart,
    Spinner,
    ErrorMessage,
  ],
  // PERF-BASELINE: checked on every change detection pass of the whole app
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './detection-log-page.html',
  styleUrl: './detection-log-page.scss',
})
export class DetectionLogPage implements OnInit {
  protected readonly store = inject(DetectionLogStore);

  protected readonly columns: { key: LogSortKey | null; label: string; num?: boolean }[] = [
    { key: 'detectedAt', label: 'Date' },
    { key: 'fieldName', label: 'Field' },
    { key: 'weedName', label: 'Species' },
    { key: 'confidence', label: 'Confidence', num: true },
    { key: 'density', label: 'Density, plants/m²' },
    { key: null, label: 'Status' },
  ];

  ngOnInit(): void {
    this.store.load();
  }

  // PERF-BASELINE: the methods below are called from the template, so every change
  // detection pass filters and sorts all ~5000 rows again, several times per pass.

  private source(): LogSource {
    const s = this.store.source();
    return s.status === 'success' ? s.data : EMPTY;
  }

  protected visibleRows(): Row[] {
    return applyQuery(this.store.rows(), this.store.query());
  }

  protected summary(): LogSummary {
    return summarize(this.visibleRows());
  }

  protected fieldsList(): Field[] {
    return [...this.source().fields].sort((a, b) => a.name.localeCompare(b.name));
  }

  protected weedsList(): Weed[] {
    return [...this.source().weeds].sort((a, b) => a.name.localeCompare(b.name));
  }

  protected hoveredRow(): Row | null {
    return this.visibleRows().find((r) => r.id === this.store.highlightedId()) ?? null;
  }

  protected sortIcon(key: LogSortKey | null): string | null {
    const sort = this.store.query().sort;
    if (!key || sort.key !== key) return null;
    return sort.dir === 'asc' ? 'arrow_upward' : 'arrow_downward';
  }
}
