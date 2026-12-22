/** What the fields share that change their own value, as from a button in them. */
import type { KeyEvent } from '../../src/keys';

/** What is used of an event, which each framework types in its own way. */
export type FieldEvent = { currentTarget: unknown };
export type FieldKeyEvent = KeyEvent;

/** The `<input>` that fired the event, or the one beside the button that did. */
export function inputOf(e: FieldEvent): HTMLInputElement | null {
  const el = e.currentTarget;
  if (el instanceof HTMLInputElement) return el;
  return el instanceof Element ? (el.parentElement?.querySelector('input') ?? null) : null;
}

/**
 * Sets the value as if it was typed, so that `onInput` and `onChange` hear it. Through the setter
 * of the prototype: React puts its own on the element, and takes a value set there for its own.
 */
export function typeValue(input: HTMLInputElement, value: string): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
  tellChange(input);
}

export function tellChange(input: HTMLInputElement): void {
  for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }));
}
