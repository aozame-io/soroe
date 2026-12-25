/** The rich text editor as it is drawn from src/: its field, its buttons, and the Markdown the app gets. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, named, one } from '../../../tests/stage';

setupDom();
const { RichTextEditor } = await import('../src/rich');
type Props = Parameters<typeof RichTextEditor>[0];

afterEach(() => {
  clear();
  document.querySelector('#note-label')?.remove();
});

const onChange = mock((_markdown: string): void => undefined);
const last = (): unknown => onChange.mock.calls.at(-1)?.[0];
/** Until effects have run and the page is drawn again. */
const tick = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 50);
  });
async function show(props: Props = {}): Promise<void> {
  onChange.mockClear();
  draw(RichTextEditor, { 'aria-label': 'Note', onChange, ...props });
  // The editing surface comes with the first effect, later when the machine is busy
  await waitFor(() => all('[role="textbox"]').length === 1);
  await tick();
}
const field = (): HTMLElement => one('[role="textbox"]');
const press = (el: Element, key: string, more: KeyboardEventInit = {}): boolean =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }));
describe('the field', () => {
  test('is a text box of several lines, with the text drawn as the viewer draws it', async () => {
    await show({
      id: 'note',
      defaultValue: '# Title\n\nSome **bold** words.\n\n| a |\n| - |\n| 1 |',
    });
    expect(field().id).toBe('note');
    expect(field().getAttribute('aria-multiline')).toBe('true');
    expect(field().getAttribute('aria-label')).toBe('Note');
    expect(field().getAttribute('contenteditable')).toBe('true');
    expect(field().classList.contains('soroe-markdown')).toBe(true);
    expect(field().querySelector('h1.soroe-heading')?.textContent).toBe('Title');
    expect(field().querySelector('strong')?.textContent).toBe('bold');
    // What the editor does not write by itself is there as it was written
    expect(field().querySelector('pre[data-source]')?.textContent).toBe('| a |\n| - |\n| 1 |');
  });

  test('says what it is to screen readers: described, wrong, needed', async () => {
    await show({ invalid: true, required: true, 'aria-describedby': 'hint', rows: 3 });
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(field().getAttribute('aria-required')).toBe('true');
    expect(field().getAttribute('aria-describedby')).toBe('hint');
    expect(field().getAttribute('style')).toContain('3lh');
    expect(field().parentElement?.parentElement?.className).toContain('is-invalid');
    await show();
    await waitFor(() => !field().hasAttribute('aria-invalid'));
    expect(field().hasAttribute('aria-invalid')).toBe(false);
    expect(field().hasAttribute('aria-required')).toBe(false);
    expect(field().hasAttribute('aria-describedby')).toBe(false);
  });

  test('takes its name from the label of a FormField, and a press on that label goes to it', async () => {
    const label = document.createElement('label');
    label.id = 'note-label';
    label.textContent = 'Comment';
    document.body.append(label);
    await show({ id: 'note', 'aria-label': undefined });
    expect(field().getAttribute('aria-labelledby')).toBe('note-label');
    expect(field().hasAttribute('aria-label')).toBe(false);
    label.click();
    expect(document.activeElement).toBe(field());
  });

  test('can be read and not changed while it is read-only, and is off while disabled', async () => {
    await show({ readOnly: true, defaultValue: '- [x] done' });
    expect(field().getAttribute('contenteditable')).toBe('false');
    expect(field().getAttribute('aria-readonly')).toBe('true');
    expect(field().getAttribute('tabindex')).toBe('0');
    expect(all('[role="toolbar"] button').every((button) => button.hasAttribute('disabled'))).toBe(
      true,
    );
    expect(one('input[type="checkbox"]').hasAttribute('disabled')).toBe(true);
    press(field(), 'k', { ctrlKey: true });
    await tick();
    expect(all('input[type="url"]')).toHaveLength(0);
    await show({ disabled: true });
    await waitFor(() => field().hasAttribute('aria-disabled'));
    expect(field().getAttribute('aria-disabled')).toBe('true');
    expect(field().hasAttribute('tabindex')).toBe(false);
    expect(field().parentElement?.parentElement?.className).toContain('is-off');
    await show();
    await waitFor(() => field().getAttribute('contenteditable') === 'true');
    expect(field().getAttribute('contenteditable')).toBe('true');
    expect(named('Bold').hasAttribute('disabled')).toBe(false);
  });

  test('sends its Markdown with a form under its name', async () => {
    await show({ name: 'comment', defaultValue: 'a' });
    const sent = one('input[type="hidden"]');
    expect(sent.getAttribute('name')).toBe('comment');
    expect(sent.getAttribute('value')).toBe('a');
    named('Heading').click();
    await tick();
    expect(one('input[type="hidden"]').getAttribute('value')).toBe('## a');
    await show();
    expect(all('input[type="hidden"]')).toHaveLength(0);
  });

  test('shows the text the app keeps, and another one when the app changes it', async () => {
    await show({ value: 'one' });
    named('Bulleted list').click();
    expect(last()).toBe('- one');
    // The app did not take the change: its text is the one that counts in a form
    await show({ value: 'one', name: 'n' });
    expect(one('input[type="hidden"]').getAttribute('value')).toBe('one');
    await show({ value: '**two**' });
    await waitFor(() => field().querySelector('strong') !== null);
    expect(field().querySelector('strong')?.textContent).toBe('two');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('the buttons', () => {
  test('are a toolbar for the field, with one stop for the Tab key and the arrows between them', async () => {
    await show({ id: 'note' });
    const bar = one('[role="toolbar"]');
    expect(bar.getAttribute('aria-label')).toBe('Formatting');
    expect(bar.getAttribute('aria-controls')).toBe('note');
    expect(
      all('[role="toolbar"] button').map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Bold',
      'Italic',
      'Strikethrough',
      'Heading',
      'Quote',
      'Code',
      'Link',
      'Bulleted list',
      'Numbered list',
      'Task list',
    ]);
    expect(all('button').filter((button) => button.tabIndex === 0)).toEqual([named('Bold')]);
    named('Bold').focus();
    press(named('Bold'), 'ArrowLeft');
    expect(document.activeElement).toBe(named('Task list'));
    await tick();
    expect(all('button').filter((button) => button.tabIndex === 0)).toEqual([named('Task list')]);
    // The key that goes with Ctrl, or ⌘ on a Mac, is in the name that shows on hover
    expect(named('Bold').getAttribute('title')).toMatch(/^Bold \[(?:Ctrl|⌘) B\]$/u);
    expect(named('Bold').getAttribute('aria-keyshortcuts')).toMatch(/^(?:Control|Meta)\+B$/u);
    expect(named('Quote').getAttribute('title')).toBe('Quote');
    expect(named('Quote').hasAttribute('aria-keyshortcuts')).toBe(false);
  });

  test('change the block the caret is in, tell the app, show as pressed, and give the field the focus', async () => {
    // oxlint-disable-next-line no-restricted-syntax -- 1 つの画面を順に描き直す
    for (const [name, markdown] of [
      ['Heading', '## a b c'],
      ['Quote', '> a b c'],
      ['Code', '```\na b c\n```'],
      ['Bulleted list', '- a b c'],
      ['Numbered list', '1. a b c'],
      ['Task list', '- [ ] a b c'],
    ] as const) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await show({ defaultValue: 'a b c' });
      expect(named(name).getAttribute('aria-pressed')).toBe('false');
      named(name).click();
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await tick();
      expect(last()).toBe(markdown);
      expect(named(name).getAttribute('aria-pressed')).toBe('true');
      expect(document.activeElement).toBe(field());
      clear();
    }
  });

  test('switch a mark on for what is typed next, and off again', async () => {
    await show({ defaultValue: 'a' });
    // oxlint-disable-next-line no-restricted-syntax -- 押すたびに描き直しを待つ
    for (const name of ['Bold', 'Italic', 'Strikethrough'] as const) {
      named(name).click();
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await tick();
      expect(named(name).getAttribute('aria-pressed')).toBe('true');
      named(name).click();
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await tick();
      expect(named(name).getAttribute('aria-pressed')).toBe('false');
    }
    expect(onChange).not.toHaveBeenCalled();
  });

  test('have the words of the app in place of their own', async () => {
    await show({ words: { bold: 'Fett', done: 'Erledigt' }, defaultValue: '- [ ] a' });
    expect(all('[role="toolbar"] button')[0]?.getAttribute('aria-label')).toBe('Fett');
    expect(one('input[type="checkbox"]').getAttribute('aria-label')).toBe('Erledigt');
  });
});
