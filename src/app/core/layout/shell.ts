import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { NotificationBell } from '../notifications/notification-bell';
import { MatToolbar } from '@angular/material/toolbar';
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from '@angular/material/sidenav';
import { MatListItem, MatListItemIcon, MatNavList } from '@angular/material/list';
import { MatIcon } from '@angular/material/icon';
import { MatIconButton } from '@angular/material/button';

/**
 * Application layout after login: toolbar + sidenav + <router-outlet>.
 * Features render inside it and know nothing about it.
 */
import { ThemeService } from '../theme/theme.service';
@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbar,
    MatSidenav,
    MatSidenavContainer,
    MatSidenavContent,
    MatNavList,
    MatListItem,
    MatListItemIcon,
    MatIcon,
    MatIconButton,
    NotificationBell,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  protected logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  private readonly allNavItems = [
    { path: '/dashboard', icon: 'dashboard', label: 'Dashboard', agronomistOnly: false },
    { path: '/fields', icon: 'grass', label: 'Fields', agronomistOnly: false },
    { path: '/log', icon: 'table_rows', label: 'Detection log', agronomistOnly: false },
    { path: '/weeds', icon: 'menu_book', label: 'Weed guide', agronomistOnly: false },
    { path: '/users', icon: 'group', label: 'Users', agronomistOnly: true },
    { path: '/profile', icon: 'person', label: 'Profile', agronomistOnly: false },
  ];

  /** Menu depends on the role: farmers do not see agronomist-only pages. */
  protected readonly navItems = computed(() =>
    this.allNavItems.filter((item) => !item.agronomistOnly || this.auth.isAgronomist()),
  );
}
