/** Writing in the lines of the HTML in the Elements panel (happy-dom). */
import { expect, test } from 'bun:test';

import { flush } from '../../../support/dom';
import {
  actions,
  field,
  key,
  line,
  manager,
  named,
  press,
  pressPart,
  show,
  tell,
  type,
} from './panelStage';

const writes = (): unknown[] =>
  actions().filter((action) => /"(?:set|write|read)/u.test(JSON.stringify(action)));
const text = (words: string) => ({ type: 'setText', node: 'n3', text: words });
const compose = async (el: HTMLInputElement, value: string): Promise<void> => {
  el.value = value;
  el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
  await flush();
};

test('a text is written where it stands, and shows while it is typed', async () => {
  await pressPart(2, 'text');
  expect(document.activeElement).toBe(field('Text'));
  await type('Text', 'xy');
  await type('Text', '');
  await type('Text', 'z');
  expect(writes()).toEqual([text('xy'), text('z')]);
  await key(field('Text'), 'Escape');
  expect(writes()).toEqual([text('x')]);
  expect(() => named('Text')).toThrow();
  // Emptied and left: that is what was meant
  await pressPart(2, 'text');
  await type('Text', '');
  field('Text').blur();
  await flush();
  expect(writes()).toEqual([text('')]);
});

test('half a Japanese word is not written, and the Enter that ends it does not end the field', async () => {
  await pressPart(2, 'text');
  await compose(field('Text'), 'に');
  await compose(field('Text'), '日本');
  await key(field('Text'), 'Enter', { isComposing: true });
  expect(writes()).toEqual([]);
  expect(field('Text').value).toBe('日本');
  const el = field('Text');
  el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
  // Safari sends that Enter after the end
  await key(el, 'Enter');
  expect(writes()).toEqual([text('日本')]);
  expect(field('Text').value).toBe('日本');
  await flush(40);
  await key(field('Text'), 'Enter');
  expect(() => named('Text')).toThrow();
});

test('the Tab key goes through the parts of a line', async () => {
  const set = (more: object) => ({ type: 'setAttr', node: 'n1', ...more });
  await pressPart(0, 'name class');
  await type('Attribute', 'title');
  // Half a name says nothing: it counts when it is done
  expect(writes()).toEqual([]);
  await key(field('Attribute'), 'Tab');
  expect(writes()).toEqual([set({ name: 'title', value: 'a', was: 'class' })]);
  await type('class', 'b');
  expect(writes()).toEqual([set({ name: 'class', value: 'b' })]);
  await key(field('class'), 'Tab', { shiftKey: true });
  expect(field('Attribute').value).toBe('class');
  await key(field('Attribute'), 'Enter');
  await pressPart(0, 'new');
  await type('Attribute', 'data-x="1 2"');
  await key(field('Attribute'), 'Enter');
  await pressPart(0, 'name hidden');
  await type('Attribute', '');
  await key(field('Attribute'), 'Enter');
  expect(writes()).toEqual([set({ name: 'data-x', value: '1 2' }), set({ name: 'hidden' })]);
});

test('the keys open a line, too, and a press in the field is not a choice', async () => {
  const row = line(2).closest('[role="treeitem"]');
  if (row === null) throw new Error('no row');
  await key(row, 'F2');
  // An element without attributes: a new one comes first
  expect(field('Attribute').value).toBe('');
  actions();
  field('Attribute').click();
  await flush();
  expect(actions()).toEqual([]);
  await key(field('Attribute'), 'Escape');
});

test('only a part of a line, or the keys on the chosen one, start the writing', async () => {
  const row = (at: number): HTMLElement => {
    const found = line(at).closest<HTMLElement>('[role="treeitem"]');
    if (found === null) throw new Error('no row');
    return found;
  };
  // Beside the parts a press chooses, and Enter does on a line that is not chosen
  line(0).click();
  await flush();
  await key(row(2), 'Enter');
  expect(() => named('Attribute')).toThrow();
  expect(() => named('class')).toThrow();
  await key(row(0), 'Enter');
  expect(field('Attribute').value).toBe('class');
  // Done with the keys: they go on from the line. Left with the pointer: they are where that went
  await key(field('Attribute'), 'Enter');
  expect(document.activeElement).toBe(row(0));
  await pressPart(0, 'name class');
  field('Attribute').blur();
  await flush();
  expect(document.activeElement).not.toBe(row(0));
  actions();
  // Twice on a part is still that part, not the whole
  line(2)
    .querySelector('[data-part="text"]')
    ?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  expect(writes()).toEqual([]);
});

test('a text whose line breaks count is written as a whole', async () => {
  const pre = { id: 'n9', title: '<pre>', tag: 'pre', text: 'a b', fixed: true };
  await show({ nodes: [{ ...pre, attrs: [] }], expanded: [] });
  await pressPart(0, 'whole');
  expect(writes()).toEqual([{ type: 'readHtml', node: 'n9' }]);
});

test('a long value is cut in its line, and whole in its field', async () => {
  const long = 'a'.repeat(200);
  const node = { id: 'n9', title: '<i>', tag: 'i', attrs: [['style', long] as [string, string]] };
  await show({ nodes: [node], expanded: [] });
  expect(line(0).textContent).toContain(`"${'a'.repeat(120)}…"`);
  await pressPart(0, 'value style');
  expect(field('style').value).toBe(long);
  await key(field('style'), 'Escape');
});

const area = (): HTMLTextAreaElement => {
  const el = document.querySelector('textarea');
  if (el === null) throw new Error('no box');
  return el;
};
const write = async (html: string): Promise<void> => {
  area().value = html;
  area().dispatchEvent(new InputEvent('input', { bubbles: true }));
  await flush();
};
const wrote = (html: string) => ({ type: 'writeHtml', node: 'n1', html });
const open = async (): Promise<void> => tell('soroe/devtools/html', 'n1', '<div></div>');

test('the HTML of an element is written in the place of its lines, once the tags are whole', async () => {
  await press('Edit the HTML of div.a');
  expect(writes()).toEqual([{ type: 'readHtml', node: 'n1' }]);
  await open();
  expect(document.querySelectorAll('[data-node]')).toHaveLength(2);
  await write('<p>a</p');
  await write('<p>a</p>');
  await write('<p>a</p><b>');
  expect(writes()).toEqual([wrote('<p>a</p>')]);
  // Half a tag does not go away with the focus
  area().blur();
  await flush();
  expect(area().value).toBe('<p>a</p><b>');
  await key(area(), 'Enter');
  await key(area(), 'Enter', { ctrlKey: true });
  expect(writes()).toEqual([wrote('<p>a</p><b>')]);
  expect(document.querySelector('textarea')).toBeNull();
  await open();
  await write('<i></i>');
  await key(area(), 'Escape');
  expect(writes()).toEqual([wrote('<i></i>'), wrote('<div></div>')]);
  await open();
  await write('<i></i>');
  area().blur();
  await flush();
  expect(document.querySelector('textarea')).toBeNull();
  expect(writes()).toEqual([wrote('<i></i>')]);
});

test('what an input method is still putting together is written once it is done', async () => {
  await open();
  area().value = '<p>にほん</p>';
  area().dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
  await flush();
  expect(writes()).toEqual([]);
  area().value = '<p>日本</p>';
  area().dispatchEvent(new Event('compositionend', { bubbles: true }));
  await flush();
  expect(writes()).toEqual([wrote('<p>日本</p>')]);
  await key(area(), 'Escape');
});

test('the box goes with its element', async () => {
  await open();
  await press('Inspect');
  expect(document.querySelector('textarea')).toBeNull();
  manager.globals = {};
  await open();
  await tell('storyChanged');
  expect(document.querySelector('textarea')).toBeNull();

  const chosen = (node: string) => ({ node, name: 'b', size: '', variables: [], rules: [] });
  await show({ selected: chosen('n1') });
  await open();
  // The canvas tells more of the same element: what is being typed stays
  await show({ selected: chosen('n1') });
  expect(document.querySelector('textarea')).not.toBeNull();
  await show({ selected: chosen('n3') });
  expect(document.querySelector('textarea')).toBeNull();
  // The HTML can come before the word that its element is the chosen one
  await open();
  await show({ selected: chosen('n1') });
  expect(document.querySelector('textarea')).not.toBeNull();
});
