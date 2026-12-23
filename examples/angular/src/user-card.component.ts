import { Component, EventEmitter, Input, Output } from '@angular/core';

// oxlint-disable-next-line typescript/consistent-type-imports -- コンストラクターで注入するクラスは実行時にも要る（`import type` だと Angular が型を見つけられない）
import { GreeterService } from './greeter.service';

export enum Tone {
  Neutral = 'neutral',
  Brand = 'brand',
}

/**
 * A card written the classic way: `@Input()` / `@Output()`, a service injected through the
 * constructor, a pipe from an NgModule (`standalone: false`), and Sass in `styleUrls`.
 */
@Component({
  selector: 'app-user-card',
  standalone: false,
  template: `
    <article class="card" [class.brand]="tone === 'brand'">
      <span class="avatar" aria-hidden="true">{{ name | initials }}</span>
      <p class="greeting">{{ greeter.greet(name) }}</p>
      <button type="button" (click)="follow.emit(name)">{{ actionLabel }}</button>
    </article>
  `,
  styleUrls: ['./user-card.component.scss'],
})
export class UserCardComponent {
  /** Who the card is about. */
  @Input({ required: true }) name!: string;
  @Input() tone: Tone = Tone.Neutral;
  /** The button's text. */
  @Input('action') actionLabel = 'Follow';
  /** Emits the name when the button is pressed. */
  @Output() follow = new EventEmitter<string>();

  constructor(protected readonly greeter: GreeterService) {}
}
