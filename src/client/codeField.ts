import { cx, h, toggleClass } from '#ui';

/**
 * A field to write code in: colored while typing, Tab puts in two spaces, a new line keeps the
 * indentation, and it is as tall as the code. Plain DOM, since the docs pages of the preview use it too.
 *
 * It is a `<textarea>` without a color of its own over the same text with colors, so that selecting,
 * undo, input methods and screen readers work as in any text field.
 */
import { editFor, type Edit } from './codeKeys';
import { highlightInto, type CodeLanguage } from './highlight';
import { t, uiLang } from './i18n';

import s from './codeField.module.css';

export type CodeFieldOptions = {
  id: string;
  /** What the field is for, for screen readers. */
  name: string;
  value: string;
  language: CodeLanguage;
  /** Numbers beside the lines. Long lines then scroll instead of wrapping. */
  lineNumbers?: boolean;
  error?: string | undefined;
  onInput: (value: string) => void;
};

export type CodeField = {
  element: HTMLElement;
  area: HTMLTextAreaElement;
  /** Puts in other code as if it was typed: the browser's undo brings the old one back. */
  setValue: (value: string) => void;
  /** The text under the field; `undefined` or `''` takes it away. */
  setError: (text: string | undefined) => void;
};

/** Changes the text like typing does, so that it can be undone and `input` fires. */
function apply(area: HTMLTextAreaElement, { from, to, text, start, end }: Edit): void {
  if (area.value.slice(from, to) !== text) {
    area.setSelectionRange(from, to);
    // The only way to change a field that keeps its undo history: `value` and `setRangeText` lose it
    // oxlint-disable-next-line typescript/no-deprecated -- 取り消しの履歴を残して書き換える方法が、ほかに無い
    const done = document.execCommand(text === '' ? 'delete' : 'insertText', false, text);
    if (!done) {
      area.setRangeText(text, from, to);
      area.dispatchEvent(new InputEvent('input', { bubbles: true }));
    }
  }
  area.setSelectionRange(start, end);
}

export function codeField(o: CodeFieldOptions): CodeField {
  // No `<pre>` or `<code>`: a docs page has a look of its own for those
  const code = h('div', { class: s['colors'], 'aria-hidden': 'true' });
  const numbers =
    o.lineNumbers === true ? h('span', { class: s['lines'], 'aria-hidden': 'true' }) : null;
  const error = h('div', { id: `${o.id}-error`, class: s['error'], role: 'alert' });
  const area = h('textarea', {
    class: s['area'],
    id: o.id,
    'aria-label': o.name,
    'aria-describedby': `${o.id}-error ${o.id}-keys`,
    spellcheck: 'false',
    autocapitalize: 'off',
    autocomplete: 'off',
    rows: '1',
  });
  area.value = o.value;
  const draw = (): void => {
    // The last line needs a line end after it: an empty one has no height otherwise
    highlightInto(code, `${area.value}\n`, o.language);
    if (numbers !== null)
      numbers.textContent = area.value
        .split('\n')
        .map((_, i) => String(i + 1))
        .join('\n');
  };
  draw();
  area.addEventListener('input', () => {
    draw();
    o.onInput(area.value);
  });

  // Tab writes here, so there has to be another way out for the keyboard: Escape, then Tab
  let leaving = false;
  area.addEventListener('blur', () => {
    leaving = false;
  });
  area.addEventListener('keydown', (e) => {
    if (e.key === 'Shift') return;
    const out = leaving && e.key === 'Tab';
    leaving = e.key === 'Escape';
    // While an input method is open, its keys choose words
    if (out || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || area.readOnly) return;
    const typed = { text: area.value, start: area.selectionStart, end: area.selectionEnd };
    const edit = editFor(e.key, e.shiftKey, typed);
    if (edit === undefined) return;
    e.preventDefault();
    apply(area, edit);
  });

  const frame = h(
    'div',
    { class: cx(s['frame'], numbers !== null && s['is-numbered']) },
    numbers,
    h('div', { class: s['stack'] }, code, area),
  );
  const setError = (text = ''): void => {
    if (error.textContent !== text) error.textContent = text;
    toggleClass(frame, s['is-invalid'], text !== '');
    area.ariaInvalid = String(text !== '');
  };
  setError(o.error);
  return {
    element: h(
      'div',
      null,
      frame,
      error,
      h(
        'div',
        { id: `${o.id}-keys`, class: s['keys'], ...uiLang() },
        t('Tab indents. To leave the field, press Esc, then Tab.'),
      ),
    ),
    area,
    setValue: (value) => {
      area.focus();
      const end = value.length;
      apply(area, { from: 0, to: area.value.length, text: value, start: end, end });
    },
    setError,
  };
}
