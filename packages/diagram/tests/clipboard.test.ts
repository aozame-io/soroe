/** Copy, cut and paste, and the rest of the keys that are not about moving shapes. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { readDrawio } from '../src/file/read';
import type { Diagram } from '../src/model';
import {
  canvas,
  clear,
  key,
  onScreen,
  open,
  press,
  said,
  shape,
  textsOf,
  thing,
  thingsOf,
} from './editorStage';
import { cells, fileOf, PAIR, vertex } from './samples';

setupDom();
let pair: Diagram;
beforeAll(async () => {
  pair = await readDrawio(fileOf(cells(PAIR)));
});
afterEach(clear);

/** Sends an event of the clipboard with a text in it, and gives the text that is there afterwards. */
async function clipboard(type: 'copy' | 'cut' | 'paste', text = ''): Promise<string> {
  let held = text;
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', {
    value: {
      getData: () => held,
      setData: (_: string, next: string) => {
        held = next;
      },
    },
  });
  document.dispatchEvent(event);
  await flush();
  return event.defaultPrevented ? held : '';
}

test('after a click on a button, the keys with Ctrl and the clipboard still go to the drawing', async () => {
  const editor = await open({ diagram: pair });
  one('button[aria-label="Zoom in"]').focus();
  expect(await key('a', { ctrlKey: true })).toBe(true);
  expect(said()).toBe('3 selected');
  expect(await clipboard('copy')).toStartWith('<mxfile');
  // Not the keys that a button has a use for itself
  expect(await key('Enter')).toBe(false);
  expect(await key('Delete')).toBe(false);
  expect(thingsOf(editor.now())).toHaveLength(3);
});
test('a field in a panel keeps its keys, and so does what is outside of the editor', async () => {
  await open({ diagram: pair });
  one('input[type="search"], aside input').focus();
  expect(await key('a', { ctrlKey: true })).toBe(false);
  expect(await clipboard('copy')).toBe('');
  const other = document.createElement('button');
  document.body.append(other);
  other.focus();
  expect(await key('a', { ctrlKey: true })).toBe(false);
  expect(await clipboard('copy')).toBe('');
  other.remove();
  expect(said()).toBe('');
});

describe('the clipboard', () => {
  test('a copy lands beside the first one, and once more beside that', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('b'), 350, 70);
    const copied = await clipboard('copy');
    expect(copied).toStartWith('<mxfile');
    await clipboard('paste', copied);
    expect(textsOf(editor.now())).toEqual(['One', 'Two', 'goes', 'Two']);
    expect(thingsOf(editor.now()).at(-1)).toMatchObject({ box: { x: 310, y: 50 } });
  });
  test('what is cut goes, and comes to the middle of another drawing', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('b'), 350, 70);
    const cut = await clipboard('cut');
    expect(textsOf(editor.now())).toEqual(['One']);
    clear();
    const other = await open({
      diagram: await readDrawio(cells(vertex('z', '', '', 'x="0" y="0" width="800" height="500"'))),
    });
    canvas().focus();
    await clipboard('paste', cut);
    expect(thingsOf(other.now()).at(-1)).toMatchObject({ box: { x: 350, y: 220 } });
  });
  test('another text becomes a text, and a broken drawing nothing', async () => {
    const editor = await open({ diagram: pair });
    canvas().focus();
    await clipboard('paste', ' a line\r\nand one more \n');
    expect(textsOf(editor.now()).at(-1)).toBe('a line\nand one more');
    await clipboard('paste', '   ');
    await clipboard('paste', '<mxGraphModel><root>');
    expect(editor.edits()).toBe(1);
  });
  test('it is the page’s own while the keyboard is elsewhere, or nothing is chosen', async () => {
    const editor = await open({ diagram: pair });
    expect(await clipboard('paste', 'text')).toBe('');
    canvas().focus();
    expect(await clipboard('copy')).toBe('');
    expect(editor.edits()).toBe(0);
  });
  test('read only gives a copy away and takes none', async () => {
    const editor = await open({ diagram: pair, readOnly: true });
    await press(thing('b'), 350, 70);
    const copied = await clipboard('cut');
    expect(copied).toStartWith('<mxfile');
    expect(await clipboard('paste', copied)).toBe('');
    expect(editor.edits()).toBe(0);
  });
});

describe('keys', () => {
  test('with nothing chosen the arrows move the sheet, and Shift+1 shows all of it', async () => {
    await open({ diagram: pair });
    canvas().focus();
    const before = onScreen(0, 0);
    await key('ArrowRight');
    expect(onScreen(0, 0)[0]).toBeCloseTo(before[0] - 60);
    await key('!', { code: 'Digit1', shiftKey: true });
    expect(onScreen(0, 0)).toEqual(before);
  });
  test('the order, and what is left to the browser', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('a'), 60, 60);
    await key('F', { ctrlKey: true, shiftKey: true });
    expect(textsOf(editor.now())).toEqual(['Two', 'goes', 'One']);
    await key('B', { ctrlKey: true, shiftKey: true });
    expect(textsOf(editor.now())).toEqual(['One', 'Two', 'goes']);
    expect(await key('Y', { ctrlKey: true, shiftKey: true })).toBe(false);
    expect(await key('p', { ctrlKey: true })).toBe(false);
    expect(await key('s', { ctrlKey: true, altKey: true })).toBe(false);
    expect(await key('ArrowLeft', { altKey: true })).toBe(false);
    expect(await key('x', { altKey: true })).toBe(false);
    await key('z', { ctrlKey: true });
    await key('y', { ctrlKey: true });
    expect(editor.edits()).toBe(4);
  });
  test('a group has no text to type, and Escape puts a tool away first', async () => {
    const group = vertex('g', '', 'group', 'x="40" y="40" width="200" height="100"');
    const inner = vertex('i', 'In', '', 'width="80" height="40"').replace('"1">', '"g">');
    const editor = await open({ diagram: await readDrawio(cells(group + inner)) });
    canvas().focus();
    await key('Enter');
    await key('Enter');
    expect(all('[role="application"] textarea')).toEqual([]);
    all('[aria-label="Draw a line"]')[0]?.click();
    canvas().focus();
    await key('Escape');
    expect(canvas().dataset['tool']).toBe('select');
    expect(said()).toStartWith('Group');
    expect(shape(editor.now(), 'i').box.width).toBe(80);
  });
});
