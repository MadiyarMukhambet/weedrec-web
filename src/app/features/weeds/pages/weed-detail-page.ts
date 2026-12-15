import { Component, OnInit, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TitleCasePipe } from '@angular/common';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatIconButton } from '@angular/material/button';
import { WeedsStore } from '../state/weeds.store';
import { WeedTags } from '../components/weed-tags';
import { Spinner } from '../../../shared/ui/spinner';
import { ErrorMessage } from '../../../shared/ui/error-message';

/** Container: one species — identification hints and control methods. */
@Component({
  selector: 'app-weed-detail-page',
  imports: [
    RouterLink,
    TitleCasePipe,
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatCardContent,
    MatIcon,
    MatIconButton,
    WeedTags,
    Spinner,
    ErrorMessage,
  ],
  template: `
    @switch (store.weeds().status) {
      @case ('loading') {
        <app-spinner />
      }
      @case ('error') {
        <app-error-message message="Could not load the weed guide" (retry)="store.load()" />
      }
      @case ('success') {
        @if (store.selected(); as weed) {
          <div class="header">
            <a mat-icon-button routerLink=".." aria-label="Back to weed guide"
              ><mat-icon>arrow_back</mat-icon></a
            >
            <div>
              <h1>{{ weed.name }}</h1>
              <p class="latin">{{ weed.latinName }}</p>
            </div>
          </div>
          <app-weed-tags [weed]="weed" />

          <div class="columns">
            <mat-card appearance="outlined">
              <mat-card-header>
                <mat-card-title><mat-icon>search</mat-icon> How to recognise</mat-card-title>
              </mat-card-header>
              <mat-card-content>
                <ul>
                  @for (f of weed.identification; track f) {
                    <li>{{ f }}</li>
                  }
                </ul>
                <p class="threshold">
                  Economic threshold: <strong>{{ weed.threshold }} plants/m²</strong> — above it a
                  treatment usually pays off.
                </p>
              </mat-card-content>
            </mat-card>

            <mat-card appearance="outlined">
              <mat-card-header>
                <mat-card-title><mat-icon>healing</mat-icon> How to control</mat-card-title>
              </mat-card-header>
              <mat-card-content>
                @for (m of weed.control; track $index) {
                  <div class="method">
                    <div class="method-head">
                      <strong>{{ m.action }}</strong>
                      <span class="kind">{{ m.kind | titlecase }}</span>
                      @if (m.cropGroup) {
                        <span class="kind">{{
                          m.cropGroup === 'grain' ? 'Grain crops' : 'Broadleaf crops'
                        }}</span>
                      }
                    </div>
                    <div>{{ m.details }}</div>
                    <div class="muted">When: {{ m.timing }}</div>
                  </div>
                }
                <p class="disclaimer">
                  Reference recommendations. Always check the product label and local registration.
                </p>
              </mat-card-content>
            </mat-card>
          </div>
        } @else {
          <p>Species not found.</p>
        }
      }
    }
  `,
  styles: `
    .header {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    h1 {
      margin: 0;
    }
    .latin {
      margin: 0;
      font-style: italic;
      color: var(--mat-sys-on-surface-variant);
    }
    app-weed-tags {
      display: block;
      margin: 12px 0 16px 48px;
    }
    .columns {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 16px;
      align-items: start;
    }
    mat-card-title {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    mat-card-content {
      padding-top: 12px;
    }
    ul {
      margin: 0;
      padding-left: 20px;
      line-height: 1.8;
    }
    .threshold {
      margin: 16px 0 0;
    }
    .method {
      padding: 10px 0;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    .method-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
    }
    .kind {
      padding: 1px 8px;
      border-radius: 8px;
      font: var(--mat-sys-label-small);
      background: var(--mat-sys-surface-container-highest);
    }
    .muted {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
      margin-top: 2px;
    }
    .disclaimer {
      margin: 12px 0 0;
      font: var(--mat-sys-body-small);
      font-style: italic;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class WeedDetailPage implements OnInit {
  protected readonly store = inject(WeedsStore);

  /** Route param :id, bound automatically by withComponentInputBinding(). */
  readonly id = input.required<string>();

  ngOnInit(): void {
    this.store.open(this.id());
  }
}
