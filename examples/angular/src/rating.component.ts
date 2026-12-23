import { Component, computed, input, model, output } from '@angular/core';

export type RatingSize = 'small' | 'medium' | 'large';

/**
 * A star rating written with Angular's signal APIs (`input()`, `model()`, `output()`), with its
 * template and styles in files of their own (`templateUrl`, `styleUrl`).
 */
@Component({
  selector: 'app-rating',
  templateUrl: './rating.component.html',
  styleUrl: './rating.component.css',
})
export class RatingComponent {
  /** The text before the stars. */
  label = input('Rating');
  /** How many stars there are. */
  max = input(5);
  /** The picked rating. Two-way: `[(value)]`. */
  value = model(3);
  size = input<RatingSize>('medium');
  /** Stars can't be picked. */
  readonly = input(false, { alias: 'readOnly' });
  /** Emits the new rating when a star is picked. */
  rate = output<number>();

  protected stars = computed(() => Array.from({ length: this.max() }, (_, i) => i + 1));

  protected pick(star: number): void {
    if (this.readonly()) return;
    this.value.set(star);
    this.rate.emit(star);
  }
}
