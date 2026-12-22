import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  effect,
  inject,
  untracked,
  viewChild,
} from '@angular/core';
import {
  CdkFixedSizeVirtualScroll,
  CdkVirtualForOf,
  CdkVirtualScrollViewport,
} from '@angular/cdk/scrolling';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { DetectionLogStore } from '../state/detection-log.store';
import { LogRow as Row, LogSortKey } from '../state/log-rows';
import { LogFilters } from '../components/log-filters';
import { LogRow, ROW_HEIGHT } from '../components/log-row';
import { BarChart } from '../../../shared/ui/bar-chart';
import { Spinner } from '../../../shared/ui/spinner';
import { ErrorMessage } from '../../../shared/ui/error-message';

/**
 * Container: every species the model found on every scan, as one searchable table.
 *
 * The table is virtualised: of ~5000 rows only the ~30 around the visible part are rendered.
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
    CdkVirtualScrollViewport,
    CdkFixedSizeVirtualScroll,
    CdkVirtualForOf,
    LogFilters,
    LogRow,
    BarChart,
    Spinner,
    ErrorMessage,
  ],
  // The store dies with the page: the next visit (or the next user) starts with a fresh query.
  providers: [DetectionLogStore],
  // Checked only when a signal its template reads changes (see the store).
  changeDetection: ChangeDetectionStrategy.OnPush,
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

  protected readonly rowHeight = ROW_HEIGHT;
  protected readonly trackById = (_: number, row: Row) => row.id;

  private readonly viewport = viewChild(CdkVirtualScrollViewport);

  constructor() {
    // A new search, filter or sort shows its first rows, not the middle of the old scroll.
    effect(() => {
      this.store.visibleRows();
      untracked(() => this.viewport()?.scrollToIndex(0));
    });
  }

  ngOnInit(): void {
    this.store.load();
  }

  /** Arrow icon for the sorted column. */
  protected readonly sortIcon = computed(() => {
    const { key, dir } = this.store.query().sort;
    return { key, icon: dir === 'asc' ? 'arrow_upward' : 'arrow_downward' };
  });
}
