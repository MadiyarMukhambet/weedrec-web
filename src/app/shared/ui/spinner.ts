import { Component } from '@angular/core';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-spinner',
  imports: [MatProgressSpinner],
  template: `<div class="wrap"><mat-spinner diameter="40" /></div>`,
  styles: `
    .wrap {
      display: flex;
      justify-content: center;
      padding: 48px;
    }
  `,
})
export class Spinner {}
