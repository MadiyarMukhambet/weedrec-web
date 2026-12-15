import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  MatCard,
  MatCardContent,
  MatCardHeader,
  MatCardSubtitle,
  MatCardTitle,
} from '@angular/material/card';
import { Weed } from '../../../shared/models/weed';
import { WeedTags } from './weed-tags';

/** Presenter: one species in the catalogue with its key identification features. */
@Component({
  selector: 'app-weed-card',
  imports: [
    RouterLink,
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatCardSubtitle,
    MatCardContent,
    WeedTags,
  ],
  template: `
    <a [routerLink]="[weed().id]" class="link">
      <mat-card appearance="outlined">
        <mat-card-header>
          <mat-card-title>{{ weed().name }}</mat-card-title>
          <mat-card-subtitle class="latin">{{ weed().latinName }}</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <app-weed-tags [weed]="weed()" />
          <ul>
            @for (f of weed().identification.slice(0, 2); track f) {
              <li>{{ f }}</li>
            }
          </ul>
        </mat-card-content>
      </mat-card>
    </a>
  `,
  styles: `
    .link {
      text-decoration: none;
      color: inherit;
      display: block;
      height: 100%;
    }
    mat-card {
      height: 100%;
      transition: box-shadow 0.2s;
    }
    mat-card:hover {
      box-shadow: var(--mat-sys-level2);
    }
    mat-card-content {
      padding-top: 12px;
    }
    .latin {
      font-style: italic;
    }
    ul {
      margin: 12px 0 0;
      padding-left: 18px;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class WeedCard {
  readonly weed = input.required<Weed>();
}
