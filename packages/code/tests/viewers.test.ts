/** The two viewers as they are drawn: their lines, buttons and names, and what the app puts beside a line. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';
import { jsx } from '../../../vendor/preact';

setupDom();
const { codeFiles, CodeViewer, DiffViewer } = await import('../src/index');
type CodeProps = Parameters<typeof CodeViewer>[0];
type DiffProps = Parameters<typeof DiffViewer>[0];

afterEach(clear);

const code = (props: CodeProps): void => draw(CodeViewer, props);
const diff = (props: DiffProps): void => draw(DiffViewer, props);
const lines = (): (string | undefined)[] =>
  all('[data-line]').map((el) => `${el.dataset['side'] ?? ''}${el.dataset['line'] ?? ''}`);
const button = (name: string): HTMLElement => {
  const found = all('button').find((el) => el.textContent === name);
  if (found === undefined) throw new Error(`no button ${name}`);
  return found;
};
const scroller = (): HTMLElement => one('[role="group"][tabindex="0"]');

describe('CodeViewer', () => {
  test('numbers the lines from where the piece begins, and marks those to talk about', () => {
    code({ text: 'a\nb\nc\n', startLine: 9, marked: [10] });
    expect(lines()).toEqual(['9', '10', '11']);
    expect(all('[class*="is-marked"]').map((el) => el.dataset['line'])).toEqual(['10']);
    // The numbers are not in the text, so that neither a copy nor a screen reader has them
    expect(one('code').textContent).toBe('a\nb\nc\n');
  });

  test('gets the colors of its language once it is there, and the text stays the same', async () => {
    code({ text: 'const a = "<b>";', name: 'a.ts' });
    expect(one('code').textContent).toBe('const a = "<b>";\n');
    await waitFor(() => all('[class*="is-keyword"]')[0]?.textContent === 'const');
    expect(one('[class*="is-string"]').textContent).toBe('"<b>"');
    expect(one('code').textContent).toBe('const a = "<b>";\n');
  });

  test('is named by the file, the language, or the app', () => {
    code({ text: 'a', name: 'src/a.py' });
    expect(scroller().getAttribute('aria-label')).toBe('src/a.py');
    code({ text: 'a', language: 'py' });
    expect(scroller().getAttribute('aria-label')).toBe('Python');
    code({ text: 'a' });
    expect(scroller().getAttribute('aria-label')).toBe('Code');
    code({ text: 'a', label: 'The answer', bar: false });
    expect(scroller().getAttribute('aria-label')).toBe('The answer');
    expect(all('button')).toEqual([]);
  });

  test('a long text is drawn line by line only where it is looked at, and `line` is always there', () => {
    const text = Array.from({ length: 5000 }, (_, at) => `line ${at + 1}`).join('\n');
    code({ text, line: 2500 });
    expect(lines().length).toBeLessThanOrEqual(200);
    expect(lines()).toContain('2500');
    expect(one('code').textContent).toBe(`${text}\n`);
  });

  test('breaks long lines when asked', async () => {
    code({ text: 'a' });
    button('Wrap lines').click();
    await waitFor(() => one('code').className.includes('is-wrapped'));
  });

  test('puts what the app gives beside each line', () => {
    code({
      text: 'a\nb',
      lineNumbers: false,
      gutter: ({ line }) => jsx('i', { children: `at ${line}` }),
    });
    expect(all('i').map((el) => el.textContent)).toEqual(['at 1', 'at 2']);
  });
});

describe('DiffViewer', () => {
  const before = Array.from({ length: 12 }, (_, at) => `line ${at + 1}`).join('\n');
  const after = before.replace('line 2\n', 'line two\nmore\n');

  test('shows the changes in one column, with the words for those who do not see the colors', () => {
    diff({ before, after, name: 'a.txt', context: 1 });
    expect(lines()).toEqual(['after1', 'before2', 'after2', 'after3', 'after4']);
    expect(one('code').textContent).toContain('Removed: line 2\nAdded: line two\nmore\n');
    expect(scroller().getAttribute('aria-label')).toBe('a.txt');
    expect(all('span').some((el) => el.textContent === 'Lines added: 2, removed: 1')).toBe(true);
  });

  test('opens the folded lines, and the focus does not get lost with the button', async () => {
    diff({ before, after, context: 1 });
    button('Show 9 unchanged lines').click();
    await waitFor(() => lines().length === 14);
    expect(document.activeElement).toBe(scroller());
  });

  test('stands side by side, each line in its column', async () => {
    diff({ before, after, context: 1 });
    const split = all('input[type="radio"]').at(1);
    split?.click();
    await waitFor(() => lines()[0] === 'before1');
    expect(lines()).toEqual([
      'before1',
      'after1',
      'before2',
      'after2',
      'after3',
      'before3',
      'after4',
    ]);
    // Where the selection begins says which column a copy takes
    one('[data-side="after"]').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(one('code').dataset['selecting']).toBe('after');
  });

  test('gives the app the side and the number of a line, once for one that did not change', () => {
    const places: string[] = [];
    const gutter: DiffProps['gutter'] = ({ side, line, file }) => {
      places.push(`${file ?? ''} ${side} ${line}`);
      return null;
    };
    diff({ before: 'a\nb', after: 'a\nc', name: 'x.txt', defaultView: 'split', gutter });
    expect(places).toEqual(['x.txt after 1', 'x.txt before 2', 'x.txt after 2']);
  });

  test('a patch of several files shows each with its name, also what has no lines', () => {
    diff({
      patch: `--- a/one.txt\n+++ b/one.txt\n@@ -5 +5 @@\n-a\n+b\n--- /dev/null\n+++ b/two.txt\n@@ -0,0 +1 @@\n+c\ndiff --git a/p.png b/p.png\nBinary files a/p.png and b/p.png differ\n`,
    });
    const text = scroller().textContent;
    expect(text).toContain('one.txt');
    expect(text).toContain('From line 5');
    expect(text).toContain('two.txt (New file)');
    expect(text).toContain('This file is not text');
    expect(lines()).toEqual(['before5', 'after5', 'after1']);
  });

  test('a text that is no patch is shown as it is, and an empty one says that nothing changed', () => {
    diff({ patch: 'nothing of the sort' });
    expect(one('code').textContent).toBe('nothing of the sort\n');
    diff({ patch: '' });
    expect(scroller().textContent).toBe('Nothing changed.');
  });
});

test('a file preview opens code as code, and a patch as its changes', () => {
  const host = (name: string, text: string): void =>
    draw(() => (codeFiles.read === 'text' ? codeFiles.view(text, { id: name, name }) : null), {});
  host('a.ts', 'const a = 1;');
  expect(lines()).toEqual(['1']);
  clear();
  host('fix.PATCH', '--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b\n');
  expect(lines()).toEqual(['before1', 'after1']);
  ['ts', 'patch', 'diff', 'txt', 'dockerfile'].forEach((ending) => {
    expect(codeFiles.endings).toContain(ending);
  });
});
