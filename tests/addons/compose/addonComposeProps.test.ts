/** The Compose panel in the catalog UI (happy-dom): the props of a part, saving, and its words. */
import { expect, test } from 'bun:test';

import { readScreen } from '../../../packages/addon-compose/src/file';
import {
  at,
  button,
  canvasDrew,
  drafts,
  E,
  emit,
  field,
  FILE,
  info,
  lastDraft,
  layers,
  open,
  panel,
  panelTitle,
  PARTS,
  section,
  setupPanel,
  status,
  tellShown,
  type,
} from '../../support/composePanel';
import { flush } from '../../support/dom';
import { range } from '../../support/range';

setupPanel();

/** The names of the fields. A switch is a label of its own, without a text. */
const fieldNames = (): string[] =>
  [...section('Props').querySelectorAll('label')].map((l) => l.textContent).filter(Boolean);

test('the props of the selected part are fields; a change is kept, and can be taken back', () => {
  open();
  button('Tag: New', section('On the screen')).click();
  const names = fieldNames();
  expect(names).toEqual(['text', 'size', 'tone', 'pill', 'data']);
  expect(field('text').value).toBe('New');
  expect(field('size').value).toBe('1');
  expect(field<HTMLSelectElement>('tone').selectedOptions[0]?.textContent).toBe('info');
  expect(field('pill').checked).toBe(true);
  expect(field<HTMLTextAreaElement>('data').value).toBe('{\n  "a": 1\n}');
  expect(button('Reset text').hidden).toBe(true);

  const text = field('text');
  type(text, 'セール');
  expect(lastDraft().root.children[2]?.props).toEqual({ text: 'セール' });
  // The same field while typing: an input method would lose its text in a new one
  expect(field('text')).toBe(text);
  expect(document.activeElement).toBe(text);
  expect(button('Reset text').hidden).toBe(false);

  type(field('size'), '2.5');
  type(field('size'), '');
  type(field('size'), '-');
  const tone = field<HTMLSelectElement>('tone');
  tone.value = '1';
  tone.dispatchEvent(new Event('change', { bubbles: true }));
  field('pill').click();
  type(field<HTMLTextAreaElement>('data'), '[1, 2]');
  expect(lastDraft().root.children[2]?.props).toEqual({
    text: 'セール',
    size: 2.5,
    tone: 2,
    pill: false,
    data: [1, 2],
  });

  const data = field<HTMLTextAreaElement>('data');
  const before = drafts().length;
  type(data, '[1, ');
  expect(data.getAttribute('aria-invalid')).toBe('true');
  expect(drafts()).toHaveLength(before);
  type(data, '{"a": 1}');
  expect(data.getAttribute('aria-invalid')).toBeNull();
  expect(lastDraft().root.children[2]?.props).not.toHaveProperty('data');

  button('Reset text').click();
  expect(field('text').value).toBe('New');
  expect(document.activeElement).toBe(field('text'));
  expect(lastDraft().root.children[2]?.props).toEqual({ size: 2.5, tone: 2, pill: false });
  // A step back shows in the fields (a click on the button takes the focus out of them)
  field('text').blur();
  range(0, 3).forEach(() => {
    button('Undo').click();
  });
  expect(field('text').value).toBe('セール');
  expect(field<HTMLTextAreaElement>('data').value).toBe('{\n  "a": 1\n}');
  range(0, 2).forEach(() => {
    button('Undo').click();
  });
  expect(field('size').value).toBe('2.5');
  expect(field<HTMLSelectElement>('tone').value).toBe('0');
  expect(field('pill').checked).toBe(true);
});

test('a part without fields says why', () => {
  open();
  const props = (): string => section('Props').textContent.replace('Props', '');
  button('Card: Plain', section('On the screen')).click();
  expect(props()).toBe('Nothing to change here.');
  button('Heading “Hi”', section('On the screen')).click();
  expect(fieldNames()).toEqual(['text', 'level']);
  button('Add Sale').click();
  expect(props()).toBe('Drawing the screen…');
  canvasDrew({
    root: lastDraft().root,
    editing: true,
    parts: { ...PARTS, 'tag--sale': info({ customRender: true }) },
  });
  expect(props()).toBe('This story draws itself, so its props cannot be changed here.');
  canvasDrew({ root: lastDraft().root, editing: true, palette: [] });
  expect(props()).toBe('There is no story "tag--sale"');
  expect(layers()).toContain('*tag--sale');
});

test('without the dev server, the code and the file can be copied', async () => {
  open();
  button('Copy the code').click();
  button('Copy the screen file').click();
  await flush();
  expect(at.copied).toEqual(['<Code />', `${JSON.stringify(FILE, null, 2)}\n`]);
  expect(status()).toBe('Copied');
  expect(() => button('Save')).toThrow();
});

test('with the dev server, the screen is saved to its file, or as a new one', () => {
  open();
  emit('ready', undefined);
  expect(button('Save').getAttribute('aria-disabled')).toBe('true');
  expect(status()).toBe('');
  button('Save').click();
  button('Add Text').click();
  expect(status()).toBe('Not saved yet');
  at.sent = [];
  button('Save').click();
  const screen = {
    ...FILE,
    root: { ...FILE.root, children: [...FILE.root.children, { layout: 'text' }] },
  };
  expect(at.sent).toEqual([
    [E('save'), { key: at.key, screen: `${JSON.stringify(screen, null, 2)}\n` }],
  ]);
  emit('saved', { key: at.key, error: 'disk full' });
  expect(status()).toBe('Could not save: disk full');
  expect(panel().querySelector('[role="status"]')?.className).toContain('bad');
  emit('saved', { key: at.key });
  expect(status()).toBe('Saved');
  expect(button('Save').getAttribute('aria-disabled')).toBe('true');
  emit('saved', { key: 'other' });

  const name = panel().querySelector<HTMLInputElement>(
    'input[aria-label="Name of the new screen"]',
  );
  if (name === null) throw new Error('no name field');
  at.sent = [];
  button('Save as a new screen').click(); // no name yet
  name.value = ' Pages/Weekly ';
  name.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
  name.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  expect(at.sent).toEqual([
    [E('save'), { key: at.key, screen: expect.any(String) as unknown, as: 'Pages/Weekly' }],
  ]);
  emit('saved', { key: at.key, as: 'Pages/Weekly' });
  expect(status()).toBe('Saved as Pages/Weekly');
});

test('each screen keeps its own steps; a story without a file key shows nothing', () => {
  open();
  button('Add Row').click();
  const first = at.key;
  at.key = 'another';
  expect(panel().textContent).toContain('Drawing the screen…');
  canvasDrew({ saved: readScreen({}).root, root: readScreen({}).root });
  expect(layers()).toEqual(['*Column']);
  expect(button('Undo').getAttribute('aria-disabled')).toBe('true');
  at.key = first;
  panel();
  expect(layers()).toHaveLength(5);
  at.key = undefined;
  at.sent = [];
  tellShown(true);
  emit('select', 'root');
  expect(panel().querySelector('section')?.parentElement?.hidden).toBe(true);
  expect(at.sent).toEqual([]);
});

test('the words follow the language of the catalog', () => {
  document.documentElement.lang = 'ja';
  expect(panelTitle()).toBeFunction();
  open();
  expect(section('画面にあるもの').textContent).toContain('縦に並べる');
  expect(section('部品').querySelector('input')?.placeholder).toBe('コンポーネントを探す');
  expect(button('元に戻す')).toBeDefined();
  document.documentElement.lang = 'zh-CN';
  panel();
  expect(button('撤销')).toBeDefined();
  document.documentElement.lang = 'en';
});
