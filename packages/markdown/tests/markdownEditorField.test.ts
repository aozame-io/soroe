/** The editor as a field of a form: its name and messages, who keeps the text, and its words. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { all, clear, draw, named, one } from '../../../tests/stage';

setupDom();
const { MarkdownEditor } = await import('../src/index');
const { editorWordsOf } = await import('../src/editorWords');
type Props = Parameters<typeof MarkdownEditor>[0];

afterEach(() => {
  clear();
  Reflect.deleteProperty(document, 'execCommand');
});

const show = (props: Props = {}): void => draw(MarkdownEditor, { 'aria-label': 'Note', ...props });
const field = (): HTMLTextAreaElement => {
  const el = one('textarea');
  if (!(el instanceof HTMLTextAreaElement)) throw new Error('not a text field');
  return el;
};
/** Types the text and selects `start`–`end` of it. */
function type(text: string, start: number, end = start): void {
  field().value = text;
  field().dispatchEvent(new Event('input', { bubbles: true }));
  field().setSelectionRange(start, end);
}
const press = (el: Element, key: string, more: KeyboardEventInit = {}): boolean =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }));
describe('as a field of a form', () => {
  test('takes its name, its label and its messages, and says when the text cannot be used', () => {
    show({
      id: 'c',
      name: 'comment',
      rows: 4,
      placeholder: 'Write',
      required: true,
      invalid: true,
      'aria-describedby': 'c-hint',
    });
    const el = field();
    expect([el.id, el.name, el.getAttribute('rows'), el.placeholder, el.required]).toEqual([
      'c',
      'comment',
      '4',
      'Write',
      true,
    ]);
    expect(el.getAttribute('aria-invalid')).toBe('true');
    expect(el.getAttribute('aria-describedby')).toBe('c-hint');
    expect(el.getAttribute('aria-label')).toBe('Note');
    expect(one('.soroe-editor').className).toBe('soroe-editor is-invalid');
    show();
    expect(field().getAttribute('rows')).toBe('8');
    expect(field().id).not.toBe('');
    expect(one('[role="toolbar"]').getAttribute('aria-controls')).toBe(field().id);
  });

  test('shows the text the app keeps, and tells it what is typed', () => {
    const onChange = mock((_text: string): void => undefined);
    show({ value: 'kept', onChange });
    expect(field().value).toBe('kept');
    type('kept!', 5);
    expect(onChange).toHaveBeenLastCalledWith('kept!');
    show({ value: 'other', onChange });
    expect(field().value).toBe('other');
  });

  test('cannot be changed while it is disabled or only for reading, but can still be previewed then', () => {
    show({ defaultValue: 'a', readOnly: true });
    field().setSelectionRange(0, 1);
    named('Bold').click();
    expect(press(field(), 'b', { ctrlKey: true })).toBe(true);
    expect(field().value).toBe('a');
    expect(all('button:disabled')).toHaveLength(10);
    expect(named('Preview').tabIndex).toBe(0);
    clear();
    show({ defaultValue: 'a', disabled: true });
    expect(all('button:disabled')).toHaveLength(11);
    expect(one('.soroe-editor').className).toBe('soroe-editor is-off');
  });
});

test('the words are English, Japanese or Chinese by the locale, and the app can give its own', () => {
  expect(editorWordsOf('en-US').bold).toBe('Bold');
  expect(editorWordsOf('ja-JP').bold).toBe('太字');
  expect(editorWordsOf('zh-Hans').preview).toBe('预览');
  expect(editorWordsOf('fr').bold).toBe('Bold');
  expect(editorWordsOf('ja', { bold: 'ボールド' })).toMatchObject({
    bold: 'ボールド',
    italic: '斜体',
  });
  show({ words: { bold: 'Strong', formatting: 'Signs' } });
  expect(named('Strong').title).toBe('Strong');
  expect(one('[role="toolbar"]').getAttribute('aria-label')).toBe('Signs');
});

test('the text of the field is written for each framework: hono on a server needs it between the tags', async () => {
  const [react, preact, hono] = await Promise.all([
    import('../src/editing.react'),
    import('../src/editing.preact'),
    import('../src/editing.hono'),
  ]);
  expect(react.typedText('a')).toEqual({ value: 'a' });
  expect(preact.typedText('a')).toEqual({ value: 'a' });
  expect(hono.typedText('a')).toEqual({ value: 'a', children: 'a' });
});
