/** The editor as it is drawn from src/: its buttons, its keys, and what must not happen while a word is being composed. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, named, one } from '../../../tests/stage';

setupDom();
const { MarkdownEditor } = await import('../src/index');
const { isApple, shortcutOf } = await import('../src/field');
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
/** Until effects have run and the page is drawn again. */
const tick = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 50);
  });

describe('the buttons', () => {
  test('are a toolbar for the field, with one stop for the Tab key', () => {
    show({ id: 'note' });
    const bar = one('[role="toolbar"]');
    expect(bar.getAttribute('aria-label')).toBe('Formatting');
    expect(bar.getAttribute('aria-controls')).toBe('note');
    expect(all('button').map((button) => button.getAttribute('aria-label'))).toEqual([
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
      'Preview',
    ]);
    expect(all('button').filter((button) => button.tabIndex === 0)).toEqual([named('Bold')]);
    expect(all('button svg[aria-hidden="true"] path')).toHaveLength(11);
  });

  test('write into the field, tell the app, and give the field the focus back with the words selected', () => {
    const onChange = mock((_text: string): void => undefined);
    show({ onChange, defaultValue: 'a b c' });
    field().setSelectionRange(2, 3);
    named('Bold').click();
    expect(field().value).toBe('a **b** c');
    expect(onChange).toHaveBeenLastCalledWith('a **b** c');
    expect(document.activeElement).toBe(field());
    expect([field().selectionStart, field().selectionEnd]).toEqual([4, 5]);
    named('Bold').click();
    expect(field().value).toBe('a b c');
    (
      [
        ['Italic', 'a *b* c'],
        ['Strikethrough', 'a ~~b~~ c'],
        ['Heading', '## a b c'],
        ['Quote', '> a b c'],
        ['Code', 'a `b` c'],
        ['Link', 'a [b](url) c'],
        ['Bulleted list', '- a b c'],
        ['Numbered list', '1. a b c'],
        ['Task list', '- [ ] a b c'],
      ] as const
    ).forEach(([name, text]) => {
      type('a b c', 2, 3);
      named(name).click();
      expect(field().value).toBe(text);
    });
  });

  test('write as typing does where the browser has a way, so that undo takes it back', () => {
    const typedIn: string[] = [];
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: (command: string, _ui: boolean, text: string) => {
        typedIn.push(`${command}:${text}`);
        const el = field();
        el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      },
    });
    const onChange = mock((_text: string): void => undefined);
    show({ onChange, defaultValue: '- a\n- ' });
    field().setSelectionRange(2, 3);
    named('Bold').click();
    expect(typedIn).toEqual(['insertText:**a**']);
    expect(onChange).toHaveBeenCalledTimes(1);
    field().setSelectionRange(12, 12);
    press(field(), 'Enter');
    expect(typedIn).toEqual(['insertText:**a**', 'delete:']);
    expect(field().value).toBe('- **a**\n');
  });

  test('the arrows, Home and End go from button to button, and Tab comes back to the last one', async () => {
    show();
    named('Bold').focus();
    press(named('Bold'), 'ArrowRight');
    expect(document.activeElement).toBe(named('Italic'));
    await tick();
    expect(all('button').filter((button) => button.tabIndex === 0)).toEqual([named('Italic')]);
    press(named('Italic'), 'End');
    expect(document.activeElement).toBe(named('Preview'));
    press(named('Preview'), 'ArrowRight');
    expect(document.activeElement).toBe(named('Bold'));
    press(named('Bold'), 'ArrowLeft');
    expect(document.activeElement).toBe(named('Preview'));
    press(named('Preview'), 'Home');
    expect(document.activeElement).toBe(named('Bold'));
    // With Ctrl or Alt the key belongs to the browser
    expect(press(named('Bold'), 'ArrowRight', { altKey: true })).toBe(true);
    expect(press(named('Bold'), 'a')).toBe(true);
    expect(document.activeElement).toBe(named('Bold'));
  });
});

describe('the keys in the field', () => {
  test("Enter goes on with a list and ends it, and is the browser's own anywhere else", () => {
    show();
    type('- a', 3);
    expect(press(field(), 'Enter')).toBe(false);
    expect(field().value).toBe('- a\n- ');
    expect(press(field(), 'Enter')).toBe(false);
    expect(field().value).toBe('- a\n');
    expect(press(field(), 'Enter')).toBe(true);
    type('- a', 3);
    expect(press(field(), 'Enter', { shiftKey: true })).toBe(true);
    expect(field().value).toBe('- a');
  });

  test("while a word is being composed, Enter and the shortcuts are the input method's", () => {
    show();
    type('- にほんご', 6);
    expect(press(field(), 'Enter', { isComposing: true })).toBe(true);
    expect(press(field(), 'b', { ctrlKey: true, isComposing: true })).toBe(true);
    // Safari: the Enter that takes the word says 229, and not that a word is composed
    // oxlint-disable-next-line typescript/no-deprecated -- what Safari sends
    expect(press(field(), 'Enter', { keyCode: 229 })).toBe(true);
    expect(field().value).toBe('- にほんご');
  });

  test('Ctrl with B, I, E and K are bold, italic, code and link', () => {
    show();
    (
      [
        ['b', '**a**'],
        ['B', '**a**'],
        ['i', '*a*'],
        ['e', '`a`'],
        ['k', '[a](url)'],
      ] as const
    ).forEach(([key, text]) => {
      type('a', 0, 1);
      expect(press(field(), key, { ctrlKey: true })).toBe(false);
      expect(field().value).toBe(text);
    });
    type('a', 0, 1);
    expect(press(field(), 'b', { ctrlKey: true, shiftKey: true })).toBe(true);
    expect(press(field(), 'b', { ctrlKey: true, altKey: true })).toBe(true);
    expect(press(field(), 'b', { metaKey: true })).toBe(true);
    expect(press(field(), 'z', { ctrlKey: true })).toBe(true);
    expect(field().value).toBe('a');
  });

  test('on a Mac the shortcuts are pressed with ⌘: Ctrl+B there moves the caret', async () => {
    const real = navigator.userAgent;
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Macintosh' });
    try {
      expect(isApple()).toBe(true);
      const key = { key: 'B', altKey: false, shiftKey: false, currentTarget: null };
      const prevent = { preventDefault: () => undefined };
      expect(shortcutOf({ ...key, ...prevent, metaKey: true, ctrlKey: false })).toBe('b');
      expect(shortcutOf({ ...key, ...prevent, metaKey: false, ctrlKey: true })).toBeUndefined();
      show();
      await tick();
      expect(named('Bold').title).toBe('Bold [⌘ B]');
      expect(named('Bold').getAttribute('aria-keyshortcuts')).toBe('Meta+B');
    } finally {
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: real });
    }
  });

  test('the buttons say their shortcut once the browser is known', async () => {
    show();
    await tick();
    expect(named('Bold').title).toBe('Bold [Ctrl B]');
    expect(named('Bold').getAttribute('aria-keyshortcuts')).toBe('Control+B');
    expect(named('Quote').title).toBe('Quote');
    expect(named('Quote').hasAttribute('aria-keyshortcuts')).toBe(false);
  });
});

describe('the preview', () => {
  test('shows the text as Markdown reads it, with the props of the viewer, and keeps what was typed', async () => {
    show({ defaultValue: '# Title\n\n- a\n- b', viewer: { headingLevel: 3 } });
    expect(named('Preview').getAttribute('aria-pressed')).toBe('false');
    named('Preview').click();
    await tick();
    expect(named('Preview').getAttribute('aria-pressed')).toBe('true');
    const view = one('[role="region"]');
    expect(view.getAttribute('aria-label')).toBe('Preview');
    expect(view.querySelector('h3')?.textContent).toBe('Title');
    expect(view.querySelectorAll('li')).toHaveLength(2);
    expect(field().hidden).toBe(true);
    expect(field().value).toBe('# Title\n\n- a\n- b');
    // The buttons for the signs wait; Tab reaches the one that brings the field back
    expect(all('button:disabled')).toHaveLength(10);
    expect(all('button').filter((button) => button.tabIndex === 0)).toEqual([named('Preview')]);
    named('Preview').click();
    await tick();
    expect(all('[role="region"]')).toHaveLength(0);
    expect(field().hidden).toBe(false);
  });

  test('can be left out', () => {
    show({ preview: false });
    expect(all('button')).toHaveLength(10);
  });
});

describe('a field that a form cannot send', () => {
  test('comes back from the preview, so that the browser can say what is missing there', async () => {
    show({ required: true, defaultValue: '' });
    named('Preview').click();
    await waitFor(() => field().hidden === true);
    // What a browser does with an empty field that is required, when the form is sent
    field().dispatchEvent(new Event('invalid', { cancelable: true }));
    // At once: the browser looks right after the event whether the field can take the focus
    expect(field().hidden).toBe(false);
    await waitFor(() => named('Preview').getAttribute('aria-pressed') === 'false');
    expect(field().hidden).toBe(false);
    expect(all('[role="region"]')).toHaveLength(0);
  });
});
