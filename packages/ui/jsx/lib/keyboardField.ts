/**
 * Typing into a field from keys on the screen: at the caret, over what is selected, and so that the
 * app hears it as if it was typed (`beforeinput`, which can refuse it, then `input`, and `change`
 * when the field is left).
 */

import { changing, deleting, edited, type TextEdit } from './keyboardText';

export type TextField = HTMLInputElement | HTMLTextAreaElement;

const TYPED = new Set(['text', 'search', 'tel', 'url', 'email', 'password', 'number']);

/** Whether something can be typed into it now. */
export function isTextField(el: unknown): el is TextField {
  if (el instanceof HTMLTextAreaElement) return !el.disabled && !el.readOnly;
  return el instanceof HTMLInputElement && TYPED.has(el.type) && !el.disabled && !el.readOnly;
}

/** What is selected, as two places in the value. A field that tells no caret (a number) has it at its end. */
export function selectionOf(field: TextField): [start: number, end: number] {
  const size = field.value.length;
  const read = (): [number | null, number | null] => {
    try {
      return [field.selectionStart, field.selectionEnd];
    } catch {
      // Some browsers throw where others give null
      return [null, null];
    }
  };
  const [start, end] = read();
  return [start ?? size, end ?? start ?? size];
}

const left = new WeakSet<TextField>();
/** A field that was changed from the screen says `change` when it is left, as after real typing. */
function tellWhenLeft(field: TextField): void {
  if (left.has(field)) return;
  left.add(field);
  field.addEventListener(
    'blur',
    () => {
      left.delete(field);
      field.dispatchEvent(new Event('change', { bubbles: true }));
    },
    { once: true },
  );
}

/**
 * Whether the field would hold the text. A browser empties a number field that is given a number
 * that is not finished (`1.`), so it is tried on another field first: this one keeps what it has.
 */
function keeps(field: TextField, text: string): boolean {
  if (field instanceof HTMLTextAreaElement) return true;
  const trial = document.createElement('input');
  trial.type = field.type;
  trial.value = text;
  return trial.value === text;
}

/** Does the edit in the field. False when there is none, or the field or the app does not take it. */
function edit(field: TextField, change: TextEdit | undefined, inputType: string): boolean {
  if (change === undefined) return false;
  const { text } = change;
  const [next, caret] = edited(field.value, change);
  if (text !== '' && field.maxLength >= 0 && next.length > field.maxLength) return false;
  if (!keeps(field, next)) return false;
  const data = text === '' ? null : text;
  const asked = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType, data });
  if (!field.dispatchEvent(asked)) return false;
  // Through the setter of the prototype: React puts its own on the element, and would take a value
  // set there for one it wrote itself
  const proto =
    field instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(field, next);
  try {
    field.setSelectionRange(caret, caret);
  } catch {
    // A field without a caret (a number): it stays at the end
  }
  tellWhenLeft(field);
  field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data }));
  return true;
}

/** Types at the caret, or over what is selected. */
export function typeText(field: TextField, text: string): boolean {
  const [start, end] = selectionOf(field);
  return edit(field, { start, end, text }, text === '\n' ? 'insertLineBreak' : 'insertText');
}

/**
 * Takes away what is selected, or the character before the caret. In a number field the point or the
 * minus that is left at the end goes too: `1.5` becomes `1`.
 */
export function deleteBack(field: TextField): boolean {
  const change = deleting(field.value, ...selectionOf(field));
  if (change === undefined) return false;
  const { end } = change;
  let { start } = change;
  // oxlint-disable-next-line no-restricted-syntax -- goes back until the browser would keep what is left
  while (start > 0 && !keeps(field, edited(field.value, { start, end, text: '' })[0])) start -= 1;
  return edit(field, { start, end, text: '' }, 'deleteContentBackward');
}

/** Changes the character before the caret to what `change` has for it: か to が. */
export function changeBefore(field: TextField, change: Readonly<Record<string, string>>): boolean {
  const [start, end] = selectionOf(field);
  return edit(field, changing(field.value, start, end, change), 'insertReplacementText');
}
