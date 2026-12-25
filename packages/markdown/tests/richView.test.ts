/** The editing surface of the rich text editor: what typing and the keys do, and when the app's text comes in. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';

setupDom();
const { TextSelection } = await import('../src/pm');
const { richView } = await import('../src/richView');
type Rich = ReturnType<typeof richView>;

let rich: Rich | undefined;
let host: HTMLElement | undefined;
const now = { isFixed: false, placeholder: '', done: 'Done', attributes: { role: 'textbox' } };
const onChange = mock((_markdown: string): void => undefined);
const onLink = mock((): void => undefined);

afterEach(() => {
  rich?.destroy();
  host?.remove();
  rich = undefined;
  Object.assign(now, { isFixed: false, placeholder: '' });
  onChange.mockClear();
  onLink.mockClear();
});

function open(markdown = ''): Rich {
  host = document.createElement('div');
  document.body.append(host);
  rich = richView(host, { markdown, now: () => now, onChange, onState: () => undefined, onLink });
  return rich;
}
const last = (): unknown => onChange.mock.calls.at(-1)?.[0];
/** The caret after the last letter of the document. */
function toEnd({ view }: Rich): void {
  view.dispatch(view.state.tr.setSelection(TextSelection.atEnd(view.state.doc)));
}
/** As the browser tells the editor about typed letters, one at a time. */
function type({ view }: Rich, text: string): void {
  text.split('').forEach((letter) => {
    const { from, to } = view.state.selection;
    const insert = (): ReturnType<typeof view.state.tr.insertText> =>
      view.state.tr.insertText(letter, from, to);
    const handled = view.someProp('handleTextInput', (handle) =>
      handle(view, from, to, letter, insert),
    );
    if (handled !== true) view.dispatch(insert());
  });
}
const press = ({ view }: Rich, key: string, more: KeyboardEventInit = {}): boolean =>
  view.dom.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }),
  );
const tick = (ms = 20): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

describe('typing', () => {
  test('tells the app the Markdown of the whole text', () => {
    const editor = open();
    type(editor, '日本語');
    expect(last()).toBe('日本語');
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  test('the signs of Markdown at the start of a line make the block', () => {
    (
      [
        ['# Title', '# Title'],
        ['### Title', '### Title'],
        ['- milk', '- milk'],
        ['* milk', '- milk'],
        ['1. milk', '1. milk'],
        ['7. milk', '7. milk'],
        ['> said', '> said'],
        ['```code', '```\ncode\n```'],
      ] as const
    ).forEach(([typed, markdown]) => {
      const editor = open();
      type(editor, typed);
      expect(last()).toBe(markdown);
      editor.destroy();
    });
  });

  test('`[ ] ` and `[x] ` at the start of a list item make it a task, and nowhere else', () => {
    const editor = open();
    type(editor, '- [ ] milk');
    expect(last()).toBe('- [ ] milk');
    editor.destroy();
    const second = open();
    type(second, '- [x] milk');
    expect(last()).toBe('- [x] milk');
    second.destroy();
    const third = open();
    type(third, '[ ] milk');
    expect(last()).toBe(String.raw`\[ \] milk`);
  });

  test('a sign in the middle of a line is a sign, and is given to the app so that it stays one', () => {
    const editor = open();
    type(editor, 'a # b - c');
    expect(last()).toBe('a # b - c');
    type(editor, ' *d*');
    expect(last()).toBe(String.raw`a # b - c \*d\*`);
  });
});

describe('the keys', () => {
  test('Ctrl with B, I, E and Shift with X switch a mark on for what is typed next', () => {
    (
      [
        ['b', {}, 'a**b**'],
        ['i', {}, 'a*b*'],
        ['e', {}, 'a`b`'],
        ['x', { shiftKey: true }, 'a~~b~~'],
      ] as const
    ).forEach(([key, more, markdown]) => {
      const editor = open('a');
      toEnd(editor);
      expect(press(editor, key, { ctrlKey: true, ...more })).toBe(false);
      type(editor, 'b');
      expect(last()).toBe(markdown);
      editor.destroy();
    });
  });

  test('Ctrl and K asks the app for the address of a link', () => {
    const editor = open('a');
    expect(press(editor, 'k', { ctrlKey: true })).toBe(false);
    expect(onLink).toHaveBeenCalledTimes(1);
  });

  test('Enter in a list starts the next item, and on an empty item ends the list', () => {
    const editor = open('- milk');
    toEnd(editor);
    press(editor, 'Enter');
    type(editor, 'eggs');
    expect(last()).toBe('- milk\n- eggs');
    press(editor, 'Enter');
    press(editor, 'Enter');
    type(editor, 'after');
    expect(last()).toBe('- milk\n- eggs\n\nafter');
  });

  test('Shift and Enter breaks the line in its paragraph', () => {
    const editor = open('one');
    toEnd(editor);
    press(editor, 'Enter', { shiftKey: true });
    type(editor, 'two');
    expect(last()).toBe('one\\\ntwo');
  });

  test('Ctrl and Enter checks the task the caret is in', () => {
    const editor = open('- [ ] milk');
    toEnd(editor);
    press(editor, 'Enter', { ctrlKey: true });
    expect(last()).toBe('- [x] milk');
  });

  test('Ctrl with ] and [ moves a list item in and out; Tab is left to the browser', () => {
    const editor = open('- milk\n- eggs');
    toEnd(editor);
    expect(press(editor, 'Tab')).toBe(true);
    press(editor, ']', { ctrlKey: true });
    expect(last()).toBe('- milk\n  - eggs');
    press(editor, '[', { ctrlKey: true });
    expect(last()).toBe('- milk\n- eggs');
  });

  test('Ctrl with Z and Y take a change back and bring it again; Backspace takes back a block made by typing', async () => {
    const editor = open('a');
    toEnd(editor);
    type(editor, 'b');
    await tick(600);
    type(editor, 'c');
    press(editor, 'z', { ctrlKey: true });
    expect(last()).toBe('ab');
    press(editor, 'y', { ctrlKey: true });
    expect(last()).toBe('abc');
    press(editor, 'z', { ctrlKey: true });
    press(editor, 'z', { ctrlKey: true, shiftKey: true });
    expect(last()).toBe('abc');
    const second = open();
    type(second, '# ');
    press(second, 'Backspace');
    expect(second.view.state.doc.textContent).toBe('# ');
  });
});

describe('a task', () => {
  test('has a box with a name, which checks it', () => {
    const editor = open('- [ ] milk\n- eggs');
    const boxes = [...editor.view.dom.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
    // The Tab key leaves the field and does not stop at every box
    expect(boxes.map((box) => box.tabIndex)).toEqual(boxes.map(() => -1));
    expect(boxes).toHaveLength(1);
    const [box] = boxes;
    expect(box?.getAttribute('aria-label')).toBe('Done');
    expect(box?.checked).toBe(false);
    if (box === undefined) throw new Error('no box');
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    expect(last()).toBe('- [x] milk\n- eggs');
    expect(editor.view.dom.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(
      true,
    );
  });

  test('cannot be checked while the text is fixed', () => {
    now.isFixed = true;
    const editor = open('- [x] milk');
    expect(editor.view.dom.querySelector<HTMLInputElement>('input')?.disabled).toBe(true);
    expect(editor.view.dom.getAttribute('contenteditable')).toBe('false');
    now.isFixed = false;
    editor.refresh();
    expect(editor.view.dom.getAttribute('contenteditable')).toBe('true');
  });
});

describe('the words shown while nothing is written', () => {
  test('are on the empty first line, and gone with the first letter', () => {
    now.placeholder = 'Write here';
    const editor = open();
    expect(editor.view.dom.querySelector('p')?.dataset['hint']).toBe('Write here');
    type(editor, 'a');
    expect(editor.view.dom.querySelector('[data-hint]')).toBeNull();
  });

  test('are not there without words to show', () => {
    expect(open().view.dom.querySelector('[data-hint]')).toBeNull();
  });
});

describe("the app's text", () => {
  test('comes in when it is another one than the editor gave, without telling the app', () => {
    const editor = open('one');
    editor.load('**two**');
    expect(editor.view.dom.querySelector('strong')?.textContent).toBe('two');
    expect(onChange).not.toHaveBeenCalled();
    toEnd(editor);
    type(editor, '!');
    // Bold goes on at its end, as in any editor
    expect(last()).toBe('**two!**');
    // The text the editor gave last changes nothing: the caret stays where it is
    const { from } = editor.view.state.selection;
    editor.load('**two!**');
    expect(editor.view.state.selection.from).toBe(from);
  });

  test('that the editor gave a moment ago and that comes back late changes nothing', () => {
    // A framework that draws later than the keys come gives `a` back when the text is already `ab`
    const editor = open('');
    type(editor, 'ab');
    expect(onChange.mock.calls.map(([markdown]) => markdown)).toEqual(['a', 'ab']);
    editor.load('a');
    // hono/jsx gives each one twice
    editor.load('a');
    expect(editor.view.state.doc.textContent).toBe('ab');
    type(editor, 'c');
    expect(last()).toBe('abc');
    editor.load('ab');
    editor.load('abc');
    expect(editor.view.state.doc.textContent).toBe('abc');
    // Once the app has the last text, an earlier one is a text of the app as any other
    editor.load('a');
    expect(editor.view.state.doc.textContent).toBe('a');
  });

  test('waits while a word is being composed, and comes in after', async () => {
    const editor = open('one');
    editor.view.dom.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    expect(editor.view.composing).toBe(true);
    editor.load('two');
    expect(editor.view.state.doc.textContent).toBe('one');
    editor.view.dom.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await tick(80);
    expect(editor.view.state.doc.textContent).toBe('two');
  });

  test('run does the command and gives the field the focus', () => {
    const editor = open('a');
    const command = mock(() => true);
    editor.run(command);
    expect(command).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(editor.view.dom);
  });
});
