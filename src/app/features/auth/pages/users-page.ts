import { Component, OnInit, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MatTableModule } from '@angular/material/table';
import { UsersApi } from '../data/users.api';
import { User } from '../../../shared/models/user';
import { AsyncState, failure, loading, success } from '../../../shared/utils/async-state';
import { Spinner } from '../../../shared/ui/spinner';
import { ErrorMessage } from '../../../shared/ui/error-message';

/** Agronomist-only page listing all users and their roles. Protected by agronomistGuard. */
@Component({
  selector: 'app-users-page',
  imports: [MatTableModule, Spinner, ErrorMessage],
  providers: [UsersApi],
  template: `
    <h1>Users</h1>
    @switch (state().status) {
      @case ('loading') {
        <app-spinner />
      }
      @case ('error') {
        <app-error-message message="Could not load users" (retry)="load()" />
      }
      @case ('success') {
        <table mat-table [dataSource]="users()" class="table">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let u">{{ u.name }}</td>
          </ng-container>
          <ng-container matColumnDef="email">
            <th mat-header-cell *matHeaderCellDef>Email</th>
            <td mat-cell *matCellDef="let u">{{ u.email }}</td>
          </ng-container>
          <ng-container matColumnDef="farm">
            <th mat-header-cell *matHeaderCellDef>Farm / region</th>
            <td mat-cell *matCellDef="let u">
              {{ u.farmName ?? '—' }}{{ u.region ? ' · ' + u.region : '' }}
            </td>
          </ng-container>
          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef>Role</th>
            <td mat-cell *matCellDef="let u">
              <span class="role" [class.agronomist]="u.role === 'agronomist'">{{ u.role }}</span>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
      }
    }
  `,
  styles: `
    .table {
      max-width: 720px;
    }
    .role {
      font: var(--mat-sys-label-small);
      text-transform: uppercase;
      padding: 2px 8px;
      border-radius: 8px;
      background: var(--mat-sys-surface-container-highest);
      color: var(--mat-sys-on-surface-variant);
    }
    .role.agronomist {
      background: var(--mat-sys-primary);
      color: var(--mat-sys-on-primary);
    }
  `,
})
export class UsersPage implements OnInit {
  private readonly api = inject(UsersApi);

  protected readonly state = signal<AsyncState<User[]>>(loading());
  protected readonly columns = ['name', 'email', 'farm', 'role'];

  protected users(): User[] {
    const s = this.state();
    return s.status === 'success' ? s.data : [];
  }

  ngOnInit(): void {
    this.load();
  }

  protected async load(): Promise<void> {
    this.state.set(loading());
    try {
      this.state.set(success(await firstValueFrom(this.api.getUsers())));
    } catch {
      this.state.set(failure('Could not load users'));
    }
  }
}
