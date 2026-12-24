/** Puts text into a field as if it was typed: for an emoji that is chosen beside the field. */

/**
 * Types `text` where the caret of a field is (or in place of what is selected there), and gives the
 * field the focus. The field hears it as typing (`onInput`, `onChange`), and undo takes it back.
 * For an `<input>`, a `<textarea>`, or an element that is edited in place (`contenteditable`).
 */
export function insertAtCaret(field: HTMLElement, text: string): void {
  field.focus();
  // oxlint-disable-next-line typescript/no-deprecated -- 入力欄の「元に戻す」の履歴を保てるのは、いまもこれだけ
  if ('execCommand' in document && document.execCommand('insertText', false, text)) return;
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
  const at = field.selectionStart ?? field.value.length;
  field.setRangeText(text, at, field.selectionEnd ?? at, 'end');
  field.dispatchEvent(
    new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }),
  );
}
