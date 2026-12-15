import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  MatCard,
  MatCardContent,
  MatCardHeader,
  MatCardSubtitle,
  MatCardTitle,
} from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { NotificationService } from '../../../core/notifications/notification.service';
import { DashboardApi } from '../data/dashboard.api';
import { DashboardStore } from '../state/dashboard.store';
import { StatCard } from '../components/stat-card';
import { BarChart } from '../../../shared/ui/bar-chart';
import { Spinner } from '../../../shared/ui/spinner';
import { ErrorMessage } from '../../../shared/ui/error-message';

/**
 * Container for the dashboard. DashboardApi and DashboardStore are provided at the
 * COMPONENT level: a fresh instance (and fresh data) every time the page is opened.
 */
@Component({
  selector: 'app-dashboard-page',
  imports: [
    DatePipe,
    MatIcon,
    RouterLink,
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatCardContent,
    MatCardSubtitle,
    StatCard,
    BarChart,
    Spinner,
    ErrorMessage,
  ],
  providers: [DashboardApi, DashboardStore],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage implements OnInit {
  protected readonly store = inject(DashboardStore);
  /** Recent activity comes from a core service, not from another feature. */
  protected readonly notifications = inject(NotificationService);

  ngOnInit(): void {
    this.store.load();
  }
}
