import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Detection } from '../../../shared/models/detection';
import { Weed } from '../../../shared/models/weed';
import { InfestationBadge } from '../../../shared/ui/infestation-badge';
import { infestationLevel, totalDensity } from '../../../shared/utils/infestation';

/**
 * Presenter: history of model results for one field.
 * Shows every recognised species with confidence and density; emits "verify" for agronomists.
 */
@Component({
  selector: 'app-detection-list',
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    PercentPipe,
    MatCard,
    MatCardContent,
    MatButton,
    MatIcon,
    InfestationBadge,
  ],
  templateUrl: './detection-list.html',
  styleUrl: './detection-list.scss',
})
export class DetectionList {
  readonly detections = input.required<Detection[]>();
  readonly weeds = input.required<Map<string, Weed>>();
  readonly canVerify = input(false);
  readonly verify = output<Detection>();

  protected readonly total = totalDensity;
  protected readonly level = (d: Detection) => infestationLevel(totalDensity(d));

  /** Species of one detection, densest first. */
  protected sorted(d: Detection) {
    return [...d.weeds].sort((a, b) => b.density - a.density);
  }

  /** Bar width relative to the densest species on the same image. */
  protected barWidth(d: Detection, density: number): number {
    const max = Math.max(...d.weeds.map((w) => w.density), 1);
    return (density / max) * 100;
  }
}
