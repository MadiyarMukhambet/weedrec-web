import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  MatCard,
  MatCardAvatar,
  MatCardContent,
  MatCardHeader,
  MatCardTitle,
} from '@angular/material/card';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatButton } from '@angular/material/button';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/notifications/notification.service';

/**
 * Profile page: shows account details and lets the user change their display name.
 * Part of the auth feature (authentication and profile management); uses only core services.
 */
@Component({
  selector: 'app-profile-page',
  imports: [
    ReactiveFormsModule,
    MatCard,
    MatCardAvatar,
    MatCardHeader,
    MatCardTitle,
    MatCardContent,
    MatFormField,
    MatLabel,
    MatError,
    MatInput,
    MatButton,
  ],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.scss',
})
export class ProfilePage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
  });

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.form.setValue({ name: this.auth.currentUser()?.name ?? '' });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid || this.form.pristine) return;

    this.saving.set(true);
    this.error.set(null);
    try {
      await this.auth.updateProfile({ name: this.form.getRawValue().name.trim() });
      this.form.markAsPristine();
      this.notifications.push('Profile updated');
    } catch {
      this.error.set('Could not save the profile');
    } finally {
      this.saving.set(false);
    }
  }

  protected reset(): void {
    this.ngOnInit();
    this.form.markAsPristine();
  }
}
