/** Shapes of one's own: kept from the page, put on it again, and passed on as a library. */
import { afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { DiagramError } from '../src/file/error';
import { readLibrary, writeLibrary, type OwnShape } from '../src/file/library';
import { readDrawio } from '../src/file/read';
import type { Diagram } from '../src/model';
import {
  canvas,
  clear,
  click,
  key,
  onScreen,
  open,
  pointer,
  press,
  textsOf,
  thing,
  thingsOf,
} from './editorStage';
import { cells, fileOf, packed, PAIR } from './samples';

setupDom();
let pair: Diagram;
beforeAll(async () => {
  pair = await readDrawio(fileOf(cells(PAIR)));
});
afterEach(clear);
const DRAWING = fileOf(cells(PAIR));
const names = (): string[] =>
  all('[aria-label="My shapes"] li button:first-child').map((el) => el.title);
/** The button of one's own shape, once its drawing was read. */
const own = async (name: string): Promise<HTMLElement> => {
  const selector = `aside li button[title="${name}"]`;
  await waitFor(() => all(`${selector}:not([disabled])`).length === 1);
  return one(selector);
};

describe('in the editor', () => {
  test('what is chosen is kept under its text, and a press puts it in the middle', async () => {
    const editor = await open({ diagram: pair });
    expect(one('[aria-label="Keep what is chosen as a shape"]')).toHaveProperty('disabled', true);
    canvas().focus();
    await key('a', { ctrlKey: true });
    await click('Keep what is chosen as a shape');
    expect(names()).toEqual(['One']);
    const button = await own('One');
    button.click();
    await flush();
    expect(thingsOf(editor.now())).toHaveLength(6);
    expect(textsOf(editor.now()).slice(3)).toEqual(['One', 'Two', 'goes']);
    // One step to go back
    expect(editor.edits()).toBe(1);
    expect(editor.now().pages[0]?.things.at(-1)?.id).not.toBe('l');
  });
  test('it is dragged to its place, and is on the page only when it is let go there', async () => {
    const editor = await open({
      diagram: pair,
      defaultOwnShapes: [{ name: 'Both', drawing: DRAWING }],
    });
    const button = await own('Both');
    pointer('pointerdown', button, [5, 5]);
    pointer('pointermove', button, onScreen(300, 300));
    await flush();
    expect(all('[data-thing]')).toHaveLength(6);
    expect(editor.edits()).toBe(0);
    pointer('pointerup', button, onScreen(300, 300));
    await flush();
    const first = thingsOf(editor.now())[3];
    // The two reach from 40 to 400 and from 40 to 100
    expect(first).toMatchObject({ box: { x: 120, y: 270 } });
  });
  test('the app keeps them when it wants to, and one without a text gets a number', async () => {
    const seen: (readonly OwnShape[])[] = [];
    const bare = await readDrawio(fileOf(cells(PAIR.replace('value="One"', 'value=""'))));
    await open({
      diagram: bare,
      ownShapes: [{ name: 'Mine', drawing: DRAWING }],
      onOwnShapesChange: (shapes) => {
        seen.push(shapes);
      },
    });
    await press(thing('a'), 60, 50);
    await click('Keep what is chosen as a shape');
    expect(seen[0]?.map(({ name }) => name)).toEqual(['Mine', 'Shape 2']);
    // They are what the app says they are
    expect(names()).toEqual(['Mine']);
    await click('Remove “Mine” from my shapes');
    expect(seen[1]).toEqual([]);
  });
  test.each([
    ['ja', 'マイ図形', '選んだものを図形として登録', '図形 1', '「図形 1」をマイ図形から削除'],
    ['zh-CN', '我的图形', '将所选内容保存为图形', '图形 1', '从我的图形中删除“图形 1”'],
  ])('they speak %s', async (locale, title, keep, name, remove) => {
    const bare = await readDrawio(fileOf(cells(PAIR.replace('value="One"', 'value=""'))));
    await open({ diagram: bare, locale });
    await press(thing('a'), 60, 50);
    await click(keep);
    expect(all(`[aria-label="${title}"] li button`).map((el) => el.title)).toContain(name);
    expect(all(`[aria-label="${remove}"]`)).toHaveLength(1);
  });
  test('one that is no drawing cannot be put on the page', async () => {
    await open({ diagram: pair, defaultOwnShapes: [{ name: 'Bad', drawing: '<nothing/>' }] });
    await flush();
    expect(one('aside li button[title="Bad"]')).toHaveProperty('disabled', true);
  });
  test('a library is opened below the others, and another file says that it is none', async () => {
    await open({ diagram: pair, defaultOwnShapes: [{ name: 'Mine', drawing: DRAWING }] });
    const field = one('aside input[accept=".xml,.drawio"]');
    const choose = async (text: string): Promise<void> => {
      Object.defineProperty(field, 'files', { value: [new File([text], 'a')], configurable: true });
      field.dispatchEvent(new Event('change', { bubbles: true }));
      await flush();
    };
    await choose(await writeLibrary([{ name: 'Theirs', drawing: DRAWING }]));
    await waitFor(() => names().length === 2);
    expect(names()).toEqual(['Mine', 'Theirs']);
    await choose('<svg/>');
    await waitFor(() => all('[role="alert"]').length === 1);
  });
  test('what is kept while a library is read stays', async () => {
    await open({ diagram: pair });
    const { promise, resolve } = Promise.withResolvers<string>();
    const file = Object.assign(new File([], 'a'), { text: () => promise });
    const field = one('aside input[accept=".xml,.drawio"]');
    Object.defineProperty(field, 'files', { value: [file], configurable: true });
    field.dispatchEvent(new Event('change', { bubbles: true }));
    await press(thing('a'), 60, 50);
    await click('Keep what is chosen as a shape');
    resolve(await writeLibrary([{ name: 'Theirs', drawing: DRAWING }]));
    await waitFor(() => names().length === 2);
    expect(names()).toEqual(['One', 'Theirs']);
  });
  test('they are downloaded as a library', async () => {
    await open({
      diagram: pair,
      name: 'plan',
      defaultOwnShapes: [{ name: 'Mine', drawing: DRAWING }],
    });
    const files: [string, Blob][] = [];
    const making = spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      if (blob instanceof Blob) files.push(['', blob]);
      return 'blob:x';
    });
    const pressed = (event: Event): void => {
      if (event.target instanceof HTMLAnchorElement && files[0] !== undefined)
        files[0][0] = event.target.download;
      event.preventDefault();
    };
    document.addEventListener('click', pressed);
    await click('More for my shapes');
    all('[role="menuitem"]')
      .find((el) => el.textContent.includes('Download as a library'))
      ?.click();
    await waitFor(() => files.length === 1 && files[0]?.[0] !== '');
    making.mockRestore();
    document.removeEventListener('click', pressed);
    expect(files[0]?.[0]).toBe('plan.xml');
    const text = await files[0]?.[1].text();
    expect(await readLibrary(text ?? '')).toMatchObject([{ name: 'Mine' }]);
  });
});

describe('library files', () => {
  const library = (...entries: unknown[]): string =>
    `<mxlibrary>${JSON.stringify(entries).replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</mxlibrary>`;
  const model = cells(PAIR);
  test('drawings in the short and in the long form, and pictures', async () => {
    const shapes = await readLibrary(
      library(
        { xml: model, w: 1, h: 1, title: 'Long' },
        { xml: packed(model), w: 1, h: 1 },
        { data: 'data:image/png;base64,ZG90cw==', w: 30, h: 20, title: 'Dots' },
      ),
    );
    expect(shapes.map(({ name }) => name)).toEqual(['Long', '2', 'Dots']);
    const read = await Promise.all(shapes.map(({ drawing }) => readDrawio(drawing)));
    expect(read.map((one_) => thingsOf(one_).length)).toEqual([3, 3, 1]);
    expect(thingsOf(read[2] ?? pair)[0]).toMatchObject({
      shape: 'image',
      image: 'data:image/png;base64,ZG90cw==',
      box: { width: 30, height: 20 },
    });
  });
  test('what is no drawing is left out', async () => {
    const wrong = [null, 3, {}, { xml: '<svg/>' }, { xml: '!!' }, { data: 'https://a.example/b' }];
    expect(await readLibrary(library(...wrong, { xml: model, title: 'Good' }))).toMatchObject([
      { name: 'Good' },
    ]);
  });
  test('one that cannot be read does not keep the others from being written', async () => {
    const file = await writeLibrary([
      { name: 'Bad', drawing: 'x' },
      { name: 'Good', drawing: DRAWING },
    ]);
    expect(await readLibrary(file)).toMatchObject([{ name: 'Good' }]);
  });
  test('a text that is no library is an error', async () => {
    for (const text of ['', 'text', '<mxfile/>', '<mxlibrary>{}</mxlibrary>', '<mxlibrary>[']) {
      // eslint-disable-next-line no-await-in-loop -- a few, one after the other
      expect(await readLibrary(text).catch((error: unknown) => error)).toBeInstanceOf(DiagramError);
    }
  });
  test('it is written with a page alone and its size, as other programs read it', async () => {
    const file = await writeLibrary([{ name: 'A <b> & "c"', drawing: DRAWING }]);
    expect(file).toStartWith('<mxlibrary>[{"xml":"&lt;mxGraphModel');
    expect(file).toContain('"w":360,"h":60');
    expect(await readLibrary(file)).toMatchObject([{ name: 'A <b> & "c"' }]);
  });
});
