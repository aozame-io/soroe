/** What stands around the drawing: the bar, the shapes, the format panel, the pages, and the props. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../../tests/dom';
import { all, draw, named, one } from '../../../tests/stage';
import { DiagramEditor } from '../src/diagramEditor';
import { readDrawio } from '../src/file/read';
import { newDiagram, type Diagram, type Line } from '../src/model';
import {
  canvas,
  clear,
  click,
  key,
  onScreen,
  open,
  pointer,
  press,
  said,
  shape,
  textsOf,
  thing,
  thingsOf,
} from './editorStage';
import { cells, fileOf, PAIR } from './samples';

setupDom();
let pair: Diagram;
let saved: Map<string, string>;
beforeAll(async () => {
  pair = await readDrawio(fileOf(cells(PAIR)));
});
afterEach(clear);

const field = (label: string): HTMLInputElement | HTMLSelectElement => {
  const row = all('label').find((el) => el.textContent.startsWith(label));
  const found = row?.querySelector<HTMLInputElement | HTMLSelectElement>('input, select');
  if (found === null || found === undefined) throw new Error(`no field ${label}`);
  return found;
};
const change = async (label: string, value: string): Promise<void> => {
  const found = field(label);
  found.value = value;
  found.dispatchEvent(
    new Event(found.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }),
  );
  await flush();
};
const check = async (label: string): Promise<void> => {
  field(label).click();
  await flush();
};
const keep = async (name: string, file: Blob | undefined): Promise<void> => {
  saved.set(name, (await file?.text()) ?? '');
};
/** Catches the files that are handed to the reader. */
const catchFiles = (): void => {
  saved = new Map();
  const urls = new Map<string, Blob>();
  URL.createObjectURL = (blob: Blob) => {
    const url = `blob:${String(urls.size)}`;
    urls.set(url, blob);
    return url;
  };
  HTMLAnchorElement.prototype.click = function save(this: HTMLAnchorElement) {
    void keep(this.download, urls.get(this.getAttribute('href') ?? ''));
  };
};
const menu = async (name: string, item: string): Promise<void> => {
  await click(name);
  const found = all('button, [role="menuitem"]').find((el) => el.textContent.trim() === item);
  if (found === undefined) throw new Error(`no item ${item}`);
  found.click();
  await flush();
};

describe('the shapes', () => {
  test('a press puts one in the middle, chosen, and the next one beside it', async () => {
    const editor = await open({ defaultDiagram: newDiagram('One') });
    await click('Cylinder');
    await click('Cylinder');
    const [first, second] = thingsOf(editor.now());
    expect(first).toMatchObject({ kind: 'shape', shape: 'cylinder' });
    expect(
      second?.kind === 'shape' && first?.kind === 'shape' && second.box.x !== first.box.x,
    ).toBe(true);
    expect(said()).toBe('Cylinder, 2 of 2');
  });
  test('a mouse drags one to its place, and one let go beside the drawing is none', async () => {
    const editor = await open({ diagram: pair });
    const button = named('Cloud');
    pointer('pointerdown', button, [5, 5]);
    pointer('pointermove', button, onScreen(300, 300));
    await flush();
    // It is shown there while it is dragged
    expect(all('[data-thing]')).toHaveLength(4);
    pointer('pointerup', button, onScreen(300, 300));
    await flush();
    expect(thingsOf(editor.now()).at(-1)).toMatchObject({ shape: 'cloud' });
    expect(editor.edits()).toBe(1);
    pointer('pointerdown', button, [5, 5]);
    pointer('pointermove', button, [400, 400]);
    pointer('pointerup', button, [4000, 400]);
    pointer('pointerdown', button, [5, 5]);
    pointer('pointermove', button, [400, 400]);
    pointer('pointercancel', button, [400, 400]);
    await flush();
    expect(all('[data-thing]')).toHaveLength(4);
    expect(editor.edits()).toBe(1);
  });
});

describe('the format panel', () => {
  test('changes the look of what is chosen, and typing a number is one step', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('b'), 350, 70);
    await change('Line width', '3');
    await change('Line width', '35');
    await change('Dashes', 'dashed');
    await check('Shadow');
    expect(shape(editor.now(), 'b').look).toMatchObject({
      strokeWidth: 35,
      dash: [3, 3],
      shadow: true,
    });
    await click('Undo');
    await click('Undo');
    await click('Undo');
    expect(shape(editor.now(), 'b').look).toMatchObject({
      strokeWidth: 1,
      dash: [],
      shadow: false,
    });
  });
  test('text, place and turn', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('b'), 350, 70);
    await click('Bold');
    await click('Left');
    await change('Text size', '24');
    await change('Vertical', 'bottom');
    await change('X', '500');
    await change('Width', '0');
    await change('Rotation', '45');
    expect(shape(editor.now(), 'b')).toMatchObject({
      rotation: 45,
      box: { x: 500, y: 40, width: 1 },
      textLook: { bold: true, align: 'left', size: 24, valign: 'bottom' },
    });
  });
  test('corners, and how much shows through', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('a'), 60, 60);
    await check('Rounded corners');
    await change('Opacity', '40');
    expect(shape(editor.now(), 'a').look).toMatchObject({ rounded: false, opacity: 0.4 });
  });
  test('no fill, and a fill again', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('b'), 350, 70);
    const boxes = all('input[type="checkbox"]');
    boxes[0]?.click();
    await flush();
    expect(shape(editor.now(), 'b').look.fill).toBeUndefined();
    all('input[type="checkbox"]')[0]?.click();
    await flush();
    expect(shape(editor.now(), 'b').look.fill).toBe('#ffffff');
  });
  test('the way of a line and its ends', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('l'), 230, 70);
    await change('Route', 'curved');
    await change('Start', 'diamondHollow');
    await change('End', 'none');
    const line = thingsOf(editor.now()).find((one_): one_ is Line => one_.kind === 'line');
    expect(line).toMatchObject({
      curved: true,
      route: 'orthogonal',
      start: { head: 'diamond', filled: false },
      end: { head: 'none' },
    });
  });
  test('with nothing chosen it is the page', async () => {
    const editor = await open({ diagram: pair });
    await check('Grid');
    await change('Grid size', '25');
    expect(editor.now().pages[0]).toMatchObject({ grid: false, gridSize: 25 });
  });
});

describe('the bar', () => {
  test('duplicate, order, delete and the zoom', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('a'), 60, 60);
    await click('Duplicate');
    expect(textsOf(editor.now())).toEqual(['One', 'Two', 'goes', 'One']);
    await menu('Order and groups', 'Send to back');
    expect(thingsOf(editor.now())[1]?.id).toBe('a');
    await click('Delete');
    expect(textsOf(editor.now())).toEqual(['One', 'Two', 'goes']);
    const scale = (): string => one('[title="Zoom to 100%"]').textContent;
    await click('Zoom in');
    expect(scale()).toBe('125%');
    await click('125%');
    expect(scale()).toBe('100%');
    await click('Zoom out');
    expect(scale()).toBe('75%');
    await click('Show everything');
    expect(scale()).toBe('100%');
  });
  test('downloads the drawing and the picture of the page', async () => {
    catchFiles();
    await open({ diagram: pair, name: 'plan' });
    await menu('File', 'Download .drawio');
    await menu('File', 'Download SVG');
    await waitFor(() => saved.size === 2);
    const back = await readDrawio(saved.get('plan.drawio') ?? '');
    expect(textsOf(back)).toEqual(['One', 'Two', 'goes']);
    expect(saved.get('plan.svg')).toStartWith('<svg');
  });
  test('opens a file, and says so when it is none', async () => {
    const editor = await open({ diagram: pair });
    const input = one('input[type="file"]');
    const choose = async (text: string): Promise<void> => {
      Object.defineProperty(input, 'files', {
        value: [new File([text], 'a.drawio')],
        configurable: true,
      });
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await flush();
    };
    await choose('hello');
    expect(one('[role="alert"]').textContent).toStartWith('This file could not be opened');
    expect(editor.edits()).toBe(0);
    await choose(fileOf(cells('')));
    expect(all('[role="alert"]')).toEqual([]);
    expect(thingsOf(editor.now())).toEqual([]);
  });
});

test('pages are added, named, shown and taken away', async () => {
  const editor = await open({ diagram: pair });
  await click('Add a page');
  expect(all('[data-thing]')).toEqual([]);
  await click('Name of the page');
  const input = one('nav input');
  if (!(input instanceof HTMLInputElement)) throw new TypeError('no field');
  input.value = 'Later';
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await flush();
  expect(editor.now().pages.map((page) => page.name)).toEqual(['Page 1', 'Later']);
  await click('Page 1');
  expect(one('[aria-current="page"]').textContent).toBe('Page 1');
  expect(all('[data-thing]')).toHaveLength(3);
  await click('Delete this page');
  expect(editor.now().pages).toHaveLength(1);
});

describe('the props', () => {
  test('read only, nothing can be changed, only seen and downloaded', async () => {
    const editor = await open({ diagram: pair, readOnly: true });
    expect(all('aside')).toEqual([]);
    expect(all('[aria-label="Undo"], [aria-label="Add a page"]')).toEqual([]);
    await press(thing('a'), 60, 60);
    await key('Delete');
    await key('x');
    expect(all('textarea, [data-handle]')).toEqual([]);
    expect(editor.edits()).toBe(0);
  });
  test('another drawing is opened, and the one it passed on itself is not opened again', async () => {
    const editor = await open({ diagram: pair });
    await press(thing('a'), 60, 60);
    await key('Delete');
    const again = (diagram: Diagram): Promise<void> => {
      draw(DiagramEditor, { label: 'Test', locale: 'en', diagram });
      return flush();
    };
    await again(editor.now());
    expect(named('Undo')).toHaveProperty('disabled', false);
    await again(pair);
    await waitFor(() => all('[data-thing]').length === 3);
    expect(named('Undo')).toHaveProperty('disabled', true);
  });
  test('the words of the locale, and the app’s own', async () => {
    await open({ diagram: pair, locale: 'ja-JP', words: { shapes: '部品' } });
    expect(named('元に戻す')).toBeDefined();
    expect(named('部品')).toBeDefined();
    expect(canvas().getAttribute('aria-label')).toBe('図');
  });
});
