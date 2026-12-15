import { Component, input } from '@angular/core';
import { Weed } from '../../../shared/models/weed';

/** Presenter: small tags with the species type, lifecycle and harmfulness. */
@Component({
  selector: 'app-weed-tags',
  template: `
    <div class="tags">
      <span class="tag">{{
        weed().type === 'monocot' ? 'Grass (monocot)' : 'Broadleaf (dicot)'
      }}</span>
      <span class="tag">{{ weed().lifecycle === 'annual' ? 'Annual' : 'Perennial' }}</span>
      <span class="tag" [class]="weed().harmfulness">{{ weed().harmfulness }} harm</span>
    </div>
  `,
  styles: `
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .tag {
      padding: 2px 8px;
      border-radius: 8px;
      font: var(--mat-sys-label-small);
      background: var(--mat-sys-surface-container-highest);
      color: var(--mat-sys-on-surface-variant);
      text-transform: capitalize;
    }
    .tag.high {
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    .tag.medium {
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
    }
  `,
})
export class WeedTags {
  readonly weed = input.required<Weed>();
}
