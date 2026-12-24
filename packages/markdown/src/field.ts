/** The text field of the editor: reading what is typed, and carrying out an edit so that undo knows it. */
import { editedText, type Edit, type Typed } from './edits';

export const typedOf = (field: HTMLTextAreaElement): Typed => ({
  text: field.value,
  start: field.selectionStart,
  end: field.selectionEnd,
});

/**
 * Whether the key belongs to the input method: Enter then takes a Japanese word and must not start
 * an item, and Ctrl+B must not write signs into a word that is not finished. Safari says 229 and
 * not `isComposing` for the Enter that ends a word.
 */
export function isComposing(event: object): boolean {
  const native = 'nativeEvent' in event ? event.nativeEvent : event;
  if (!(native instanceof KeyboardEvent)) return false;
  // oxlint-disable-next-line typescript/no-deprecated -- the only sign Safari gives for that Enter
  return native.isComposing || native.keyCode === 229;
}

/** What is used of a key event, which each framework types in its own way. */
export type FieldKeyEvent = Pick<
  KeyboardEvent,
  'altKey' | 'ctrlKey' | 'currentTarget' | 'key' | 'metaKey' | 'preventDefault' | 'shiftKey'
>;

/** Whether shortcuts are pressed with ⌘ here: a Mac, an iPhone or an iPad with a keyboard. */
export const isApple = (): boolean => /Mac|iPhone|iPad/u.test(navigator.userAgent);

/**
 * The letter of a shortcut: pressed with Ctrl, or with ⌘ on a Mac. There Ctrl with a letter moves
 * the caret (Ctrl+B is one letter back, Ctrl+K cuts the line), so it is left to the system.
 */
export function shortcutOf(e: FieldKeyEvent): string | undefined {
  const isHeld = isApple() ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
  return isHeld && !e.altKey && !e.shiftKey ? e.key.toLowerCase() : undefined;
}

/** Writes as typing does, where the browser lets a script do that: undo then takes it back. */
function typeInto(field: HTMLTextAreaElement, text: string): boolean {
  try {
    // oxlint-disable-next-line typescript/no-deprecated -- nothing else writes into the undo history of a field
    return field.ownerDocument.execCommand(text === '' ? 'delete' : 'insertText', false, text);
  } catch {
    return false;
  }
}

/**
 * Carries out an edit and selects what it says. The field hears `input`, as after typing. Nothing
 * happens to a field that cannot be written in.
 */
export function edit(field: HTMLTextAreaElement, change: Edit): void {
  if (field.disabled || field.readOnly) return;
  field.focus();
  const { from, to, insert, start, end } = change;
  if (from !== to || insert !== '') {
    const after = editedText(field.value, change);
    field.setSelectionRange(from, to);
    if (!typeInto(field, insert) || field.value !== after) {
      // Through the setter of the prototype: React has its own on the element, and would not tell the app
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
        field,
        after,
      );
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  field.setSelectionRange(start, end);
}
