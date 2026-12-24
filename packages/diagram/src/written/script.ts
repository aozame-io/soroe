/** What a sequence diagram says, from the top to the bottom, before it has any places. */

export type Player = {
  readonly id: string;
  readonly label: string;
  /** What stands over the name, such as a person: a form of the list of shapes. */
  readonly figure?: string | undefined;
};
/** Players that belong together, with a color behind them. */
export type Company = {
  readonly label: string;
  readonly fill: string | undefined;
  readonly players: readonly string[];
};
export type Message = {
  readonly kind: 'message';
  readonly from: string;
  readonly to: string;
  readonly label: string;
  /** What stands at its ends: a key of `ARROW_KEYS`. */
  readonly start: string;
  readonly end: string;
  readonly isDashed: boolean;
  /** Whether the one it comes to begins to work with it, or the one it comes from ends. */
  readonly begins: boolean;
  readonly ends: boolean;
};
export type Note = {
  readonly kind: 'note';
  readonly side: 'left' | 'right' | 'over';
  readonly of: readonly string[];
  readonly label: string;
};
export type Step =
  | Message
  | Note
  /** Someone begins or ends to work. */
  | { readonly kind: 'work'; readonly id: string; readonly begins: boolean }
  /** With the next message to or from them, someone comes or goes. */
  | { readonly kind: 'comes'; readonly id: string }
  | { readonly kind: 'goes'; readonly id: string }
  /** A frame around the steps up to its `close`, or a color behind them. */
  | {
      readonly kind: 'open';
      readonly word: string;
      readonly label: string;
      readonly fill?: string | undefined;
    }
  /** The next part of the frame that is open. */
  | { readonly kind: 'part'; readonly label: string }
  | { readonly kind: 'close' };

export type Script = {
  readonly players: readonly Player[];
  readonly companies: readonly Company[];
  readonly steps: readonly Step[];
};
