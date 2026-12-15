import { Component, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

/** Presenter: only displays an error and emits an event when "Retry" is clicked. */
@Component({
  selector: 'app-error-message',
  imports: [MatButton, MatIcon],
  template: `
    <div class="wrap">
      <mat-icon>error</mat-icon>
      <p>{{ message() }}</p>
      <button mat-stroked-button (click)="retry.emit()">Retry</button>
    </div>
  `,
  styles: `
    .wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 48px;
      color: var(--mat-sys-error);
    }
  `,
})
export class ErrorMessage {
  readonly message = input.required<string>();
  readonly retry = output<void>();
}
