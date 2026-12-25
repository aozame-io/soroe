/** Copying and pasting in the rich text editor: what a text keeps on the way, and what comes in from other pages. */
import { afterEach, expect, mock, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';

setupDom();
const { TextSelection } = await import('../src/pm');
const { richView } = await import('../src/richView');
type Rich = ReturnType<typeof richView>;

const onChange = mock((_markdown: string): void => undefined);
const last = (): unknown => onChange.mock.calls.at(-1)?.[0];
const opened: { rich: Rich; host: HTMLElement }[] = [];

afterEach(() => {
  opened.splice(0).forEach(({ rich, host }) => {
    rich.destroy();
    host.remove();
  });
  onChange.mockClear();
});

function open(markdown = ''): Rich {
  const host = document.createElement('div');
  document.body.append(host);
  const rich = richView(host, {
    markdown,
    now: () => ({ isFixed: false, placeholder: '', done: 'Done', attributes: {} }),
    onChange,
    onState: () => undefined,
    onLink: () => undefined,
  });
  opened.push({ rich, host });
  return rich;
}
/** The whole text as the editor puts it on the clipboard. */
const copied = ({ view }: Rich): string =>
  view.serializeForClipboard(view.state.doc.slice(0, view.state.doc.content.size)).dom.innerHTML;

const TEXT = [
  '## Title',
  'A **bold** *word*, ~~gone~~, `code` and a [link](https://a.example "T") ![p](/p.png)',
  '3. three\n4. four',
  '- [x] done\n- [ ] open\n  - inner',
  '> quote',
  '```ts\nconst a = 1;\n```',
  '| a |\n| - |\n| 1 |',
  '---',
  'end',
].join('\n\n');

test('what is copied from the editor and pasted into it is the same text', () => {
  const from = open(TEXT);
  const html = copied(from);
  // Tasks, the first number of a list, the language of code and what is kept as written are all in the HTML
  expect(html).toContain('data-checked="true"');
  expect(html).toContain('start="3"');
  expect(html).toContain('class="language-ts"');
  const into = open();
  into.view.pasteHTML(html);
  expect(last()).toBe(TEXT);
});

test('HTML from another page comes in as the blocks and marks the editor has', () => {
  const editor = open();
  editor.view.pasteHTML(
    [
      '<h3>Title</h3>',
      '<p>A <b>bold</b> <i>word</i>, <s>gone</s>, <code>code</code> and a <a href="/page" title="T">link</a><br>next</p>',
      '<ol start="0"><li>zero</li></ol>',
      '<ol start="x"><li>one</li></ol>',
      '<blockquote><p>quote</p></blockquote>',
      '<pre><code class="language-js">let a;</code></pre>',
      '<hr>',
      '<ul><li>item</li></ul>',
    ].join(''),
  );
  expect(last()).toBe(
    [
      '### Title',
      'A **bold** *word*, ~~gone~~, `code` and a [link](/page "T")\\\nnext',
      '0. zero',
      // A list right after another one of its kind is written with the other sign, or the two would be one
      '1) one',
      '> quote',
      '```js\nlet a;\n```',
      '---',
      '- item',
    ].join('\n\n'),
  );
});

test('letters that are not bold in the page they come from are not bold here', () => {
  const editor = open();
  editor.view.pasteHTML(
    '<p><b style="font-weight: normal">plain</b> <span style="font-weight: 700">heavy</span> <span style="font-style: italic">slanted</span></p>',
  );
  expect(last()).toBe('plain **heavy** *slanted*');
});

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
/** The caret before the first letter of the last paragraph. */
function toLastLine({ view }: Rich, words: string): void {
  const at = view.state.doc.content.size - words.length - 1;
  view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, at)));
}

test('typing a number and a dot goes on with the list before, or starts one with that number', () => {
  const editor = open('1. one\n\nnext');
  toLastLine(editor, 'next');
  type(editor, '2. ');
  expect(last()).toBe('1. one\n2. next');
  const other = open('1. one\n\nnext');
  toLastLine(other, 'next');
  type(other, '7. ');
  // Another number is another list: written with the other sign, or Markdown would read one list
  expect(last()).toBe('1. one\n\n7) next');
});
