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
  ['input', 'change'].forEach((type) => {
    input.dispatchEvent(new Event(type, { bubbles: true }));
  });
}

const kept = new WeakSet<HTMLInputElement>();
/**
 * Lets a value that is set again change nothing. An unfinished date has the value `''`, and setting
 * that takes away the parts that are typed: React and Preact compare first, hono/jsx does not.
 */
export function keepTyped(input: HTMLInputElement): void {
  if (kept.has(input)) return;
  kept.add(input);
  // React has a property of its own on the element, which goes on working under this one
  const own =
    Object.getOwnPropertyDescriptor(input, 'value') ??
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  Object.defineProperty(input, 'value', {
    configurable: true,
    enumerable: true,
    get: (): unknown => own?.get?.call(input),
    set: (value: unknown) => {
      if ((value ?? '') !== own?.get?.call(input)) own?.set?.call(input, value);
    },
  });
}
