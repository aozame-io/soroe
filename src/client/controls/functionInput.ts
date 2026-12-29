import { h, muted } from '#ui';
import b from '#ui/styles/button';

/**
 * The control of a function arg: its calls go to the Actions panel, and a button opens a field to write
 * what it does in JavaScript. The field stays until the arg is put back.
 */
import { codeField, type CodeField } from '../codeField';
import { t, uiLang } from '../i18n';
import { icon } from '../icons';
import { firstCode, MAX_CODE, problemOf, type WrittenCode } from '../writtenCode';

import s from './functionInput.module.css';

export type FunctionInput = {
  /** The key of the arg. */
  arg: string;
  id: string;
  name: string;
  /** Under which name the Actions panel lists the calls, when it does. */
  action?: string | undefined;
  code?: WrittenCode | undefined;
  readonly: boolean;
  /** Hands on what was written. */
  write: (text: string) => void;
  /** Gives the arg its own function again. */
  reset: () => void;
};

/** Typing goes on for a moment after a half-written word: only then the code is read and used. */
const PAUSE = 400;

const fields = new WeakMap<Element, CodeField>();

const wordsOf = (text: string, called?: string): string | undefined =>
  problemOf(text) ??
  (called === undefined
    ? undefined
    : t('Error when it was called: {message}', { message: called }));

/** The field stays while someone types in it: only the error of the last call is written into it. */
export function tellCalled(row: Element, code: WrittenCode | undefined): void {
  const area = row.querySelector('textarea');
  const field = area === null ? undefined : fields.get(area);
  // The answer to an older text says nothing about the one in the field
  if (field !== undefined && code !== undefined && field.area.value === code.text)
    field.setError(wordsOf(code.text, code.error));
}

function editor(
  input: FunctionInput,
  code: WrittenCode,
): { element: HTMLElement; field: CodeField } {
  let waiting: ReturnType<typeof setTimeout> | undefined;
  const field = codeField({
    id: input.id,
    name: input.name,
    value: code.text,
    language: 'js',
    error: wordsOf(code.text, code.error),
    onInput: () => {
      clearTimeout(waiting);
      waiting = setTimeout(use, PAUSE);
    },
  });
  const { area } = field;
  function use(): void {
    clearTimeout(waiting);
    waiting = undefined;
    // Another story may be open by now
    if (!area.isConnected) return;
    field.setError(wordsOf(area.value));
    input.write(area.value);
  }
  // The next click may be on the component: it has to run what is in the field now
  area.addEventListener('blur', () => {
    if (waiting !== undefined) use();
  });
  area.maxLength = MAX_CODE;
  fields.set(area, field);
  const back = h(
    'button',
    {
      type: 'button',
      class: b.btn,
      ...uiLang(),
      onClick: (e) => {
        clearTimeout(waiting);
        waiting = undefined;
        if (e.currentTarget instanceof HTMLElement) e.currentTarget.focus(); // see resetButton
        input.reset();
      },
    },
    icon('reset', 's'),
    t('Back to the original'),
  );
  return { element: h('div', { class: s['written'] }, field.element, back), field };
}

export function functionInput(input: FunctionInput): HTMLElement {
  if (input.code !== undefined) return editor(input, input.code).element;
  const { action } = input;
  const closed = h('div', { class: s['closed'] });
  if (action !== undefined) closed.append(muted('action → ', h('code', null, action)));
  if (input.readonly) return action === undefined ? muted('—') : closed;
  const words = t('Write JavaScript');
  closed.append(
    h(
      'button',
      {
        type: 'button',
        class: b.btn,
        id: `write-${input.id}`,
        'aria-label': `${words}: ${input.name}`,
        ...uiLang(),
        onClick: () => {
          const { text, caret } = firstCode(input.arg);
          const { element, field } = editor(input, { text });
          closed.replaceWith(element);
          field.area.focus();
          field.area.setSelectionRange(caret, caret);
          input.write(text);
        },
      },
      words,
    ),
  );
  return closed;
}
