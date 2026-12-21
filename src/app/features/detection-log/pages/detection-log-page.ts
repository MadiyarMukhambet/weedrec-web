import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { DetectionLogStore } from '../state/detection-log.store';
import { LogSortKey } from '../state/log-rows';
import { LogFilters } from '../components/log-filters';
import { LogRow } from '../components/log-row';
import { BarChart } from '../../../shared/ui/bar-chart';
import { Spinner } from '../../../shared/ui/spinner';
import { ErrorMessage } from '../../../shared/ui/error-message';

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

  /** Arrow icon for the sorted column. */
  protected readonly sortIcon = computed(() => {
    const { key, dir } = this.store.query().sort;
    return { key, icon: dir === 'asc' ? 'arrow_upward' : 'arrow_downward' };
  });
}
