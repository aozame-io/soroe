/** The layers of a page, in the panel and as edits. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { sceneOf } from '../src/draw/scene';
import { guessed } from '../src/draw/text';
import { copyOf } from '../src/editor/copies';
import { layerOf, layersOf, movedToLayer, withLayer } from '../src/editor/layers';
import { placedAt } from '../src/editor/sizes';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import { newDiagram, plain, type Diagram, type Page } from '../src/model';
import { canvas, clear, click, key, open, press, thing, thingsOf } from './editorStage';
import { cells, fileOf, PAIR, vertex } from './samples';

setupDom();
const BOX = 'x="40" y="40" width="120" height="60"';
let two: Diagram;
beforeAll(async () => {
  two = await readDrawio(
    fileOf(
      cells(
        `${vertex('a', 'One', '', BOX)}<mxCell id="2" value="Notes" parent="0"/>${vertex('n', 'Note', '', 'x="300" y="40" width="100" height="60"').replace('parent="1"', 'parent="2"')}`,
      ),
    ),
  );
});
afterEach(clear);

const pageOf = ({ pages }: Diagram): Page => {
  const [page] = pages;
  if (page === undefined) throw new Error('no page');
  return page;
};
const names = (): string[] =>
  all('section[aria-label="Layers"] li button:first-child').map((el) => el.textContent);
const parentOf = (diagram: Diagram, id: string): string | undefined =>
  thingsOf(diagram).find((one_) => one_.id === id)?.parent;

describe('the edits', () => {
  test('the layers without the one that holds them, and where new things go', () => {
    const page = pageOf(two);
    expect(layersOf(page).map(({ id }) => id)).toEqual(['1', '2']);
    expect([layerOf(page), layerOf(page, '1'), layerOf(page, 'gone')]).toEqual(['2', '1', '2']);
  });
  test('a layer beside the only one of a new page is there in the file', async () => {
    const { pages } = newDiagram();
    const made = withLayer(pageOf({ pages, kept: undefined }), 'Second');
    const back = await readDrawio(writeDrawio({ pages: [made.page], kept: undefined }));
    expect(layersOf(pageOf(back)).map(({ text }) => plain(text))).toEqual(['', 'Second']);
  });
  test('to another layer, and nothing for what is there already', () => {
    const page = pageOf(two);
    const next = movedToLayer(page, ['a', 'n'], '2');
    expect(next.things.map(({ id }) => id)).toEqual(['0', '1', '2', 'n', 'a']);
    expect(movedToLayer(page, ['n'], '2')).toBe(page);
  });
});

describe('a text on a line', () => {
  const label =
    '<mxCell id="t" value="goes" style="edgeLabel;" vertex="1" parent="l"><mxGeometry x="0.5" relative="1" as="geometry"/></mxCell>';
  const file = (): Promise<Diagram> =>
    readDrawio(fileOf(cells(`${PAIR}${label}<mxCell id="2" value="Notes" parent="0"/>`)));
  test('stays on its line, and goes to another layer only with it', async () => {
    const page = pageOf(await file());
    expect(movedToLayer(page, ['t'], '2')).toBe(page);
    const next = movedToLayer(page, ['t', 'a'], '2');
    const parents = Object.fromEntries(next.things.map(({ id, parent }) => [id, parent]));
    expect([parents['t'], parents['a']]).toEqual(['l', '2']);
    const both = movedToLayer(page, ['l', 't'], '2').things;
    expect(both.find(({ id }) => id === 'l')?.parent).toBe('2');
    expect(both.find(({ id }) => id === 't')).toBe(page.things.find(({ id }) => id === 't'));
  });
  test('is as wide as it is made, and its copy lies where it is seen', async () => {
    const page = pageOf(await file());
    const options = { measure: guessed, live: false };
    const box = sceneOf(page, options).placed.get('t')?.box;
    if (box === undefined) throw new Error('no text');
    const wide = placedAt(page, new Map([['t', { ...box, width: 80 }]]));
    expect(sceneOf(wide, options).placed.get('t')?.box).toEqual({ ...box, width: 80 });
    const copy = copyOf(page, ['t'], { x: 10, y: 20 }, '2');
    expect(sceneOf(copy.page, options).placed.get(copy.ids[0] ?? '')?.box).toEqual({
      ...box,
      x: box.x + 10,
      y: box.y + 20,
    });
  });
  test('is not asked for its layer', async () => {
    await open({ diagram: await file() });
    const rows = (): string[] =>
      all('label')
        .map((el) => el.textContent)
        .filter((text) => text.startsWith('Layer'));
    await press(thing('a'), 60, 60);
    expect(rows()).toHaveLength(1);
    await press(thing('t'), 265, 70);
    expect(all('[data-part="frame"]')).toHaveLength(1);
    expect(rows()).toEqual([]);
  });
});

describe('the panel', () => {
  test('new things go to the marked layer', async () => {
    const editor = await open({ diagram: two });
    expect(names()).toEqual(['Notes', 'Layer 1']);
    await click('Layer 1');
    await click('Rectangle');
    const made = thingsOf(editor.now()).at(-1);
    expect(made?.parent).toBe('1');
  });
  test('a layer is added, named, moved and taken away', async () => {
    const editor = await open({ diagram: two });
    await click('Add a layer');
    expect(names()).toEqual(['Layer 3', 'Notes', 'Layer 1']);
    const field = one('section[aria-label="Layers"] input');
    if (!(field instanceof HTMLInputElement)) throw new TypeError('no field');
    field.value = 'Top';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
    expect(names()[0]).toBe('Top');
    // An empty name is none: the field says the old one again when it is left
    field.value = ' ';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    field.dispatchEvent(new FocusEvent('blur'));
    await flush();
    expect(field.value).toBe('Top');
    expect(names()[0]).toBe('Top');
    await click('Move the layer backward');
    expect(names()).toEqual(['Notes', 'Top', 'Layer 1']);
    await click('Move the layer forward');
    expect(names()[0]).toBe('Top');
    await click('Delete the marked layer');
    expect(names()).toEqual(['Notes', 'Layer 1']);
    expect(editor.edits()).toBe(5);
  });
  test('what lies on a hidden or a locked layer is not chosen', async () => {
    await open({ diagram: two });
    await click('Hide Notes');
    expect(all('[data-thing="n"]')).toEqual([]);
    await click('Hide Notes');
    await click('Lock Layer 1');
    await press(thing('a'), 60, 60);
    expect(all('[data-part="frame"]')).toEqual([]);
    canvas().focus();
    await key('a', { ctrlKey: true });
    expect(all('[data-part="frame"]')).toHaveLength(1);
  });
  test('the chosen thing goes to another layer', async () => {
    const editor = await open({ diagram: two });
    await press(thing('a'), 60, 60);
    const choose = all('label')
      .find((el) => el.textContent.startsWith('Layer'))
      ?.querySelector('select');
    if (choose === null || choose === undefined) throw new Error('no field');
    choose.value = '2';
    choose.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    expect(parentOf(editor.now(), 'a')).toBe('2');
  });
});
