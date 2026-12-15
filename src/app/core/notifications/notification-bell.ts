import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatBadge } from '@angular/material/badge';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { NotificationService } from './notification.service';

/** Toolbar bell: unread counter + dropdown with recent notifications. */
@Component({
  selector: 'app-notification-bell',
  imports: [DatePipe, MatIconButton, MatIcon, MatBadge, MatMenu, MatMenuItem, MatMenuTrigger],
  template: `
    <button
      mat-icon-button
      [matMenuTriggerFor]="menu"
      (menuOpened)="notifications.markAllRead()"
      aria-label="Notifications"
    >
      <mat-icon
        [matBadge]="notifications.unreadCount()"
        [matBadgeHidden]="notifications.unreadCount() === 0"
        matBadgeColor="warn"
        >notifications</mat-icon
      >
    </button>

    <mat-menu #menu="matMenu" class="notification-menu">
      @for (n of notifications.items().slice(0, 8); track n.id) {
        <div mat-menu-item [class.unread]="!n.read">
          <div class="message">{{ n.message }}</div>
          <div class="time">{{ n.createdAt | date: 'short' }}</div>
        </div>
      } @empty {
        <div mat-menu-item disabled>No notifications</div>
      }
    </mat-menu>
  `,
  styles: `
    .message {
      white-space: normal;
      line-height: 1.3;
    }
    .time {
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .unread .message {
      font-weight: 500;
    }
  `,
})
export class NotificationBell implements OnInit {
  protected readonly notifications = inject(NotificationService);

  ngOnInit(): void {
    this.notifications.load();
  }
}
