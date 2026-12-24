/** The list of shapes: its kinds, looking for a name, and what each shape is on the page and in a file. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { sceneOf } from '../src/draw/scene';
import { guessed } from '../src/draw/text';
import { aimAt } from '../src/editor/ports';
import { newLine } from '../src/file/fresh';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import { routeOf } from '../src/lines/route';
import { endAt, newDiagram, plain, type Shape } from '../src/model';
import { OFFERED, shapesFor } from '../src/offered';
import { wordsOf } from '../src/words';
import { clear, click, open, shape, thingsOf } from './editorStage';
import { cells, fileOf, vertex } from './samples';

setupDom();
afterEach(clear);
const SHAPES = OFFERED.flatMap(([, shapes]) => shapes);
const titles = (): string[] => all('aside button[title]').map((el) => el.title);

describe('the list', () => {
  test('every shape stands there once, with a name in each language', () => {
    expect(new Set(SHAPES).size).toBe(SHAPES.length);
    for (const locale of ['en', 'ja', 'zh']) {
      const { shapeNames } = wordsOf(locale, undefined);
      const names = SHAPES.map((name) => shapeNames[name]);
      expect(names).not.toContain(undefined);
      expect(new Set(names).size).toBe(names.length);
    }
  });
  test.each(SHAPES)('%s is the same shape again when it was written and read', async (name) => {
    const words = wordsOf('en', undefined);
    const editor = await open({ diagram: newDiagram() });
    await click(words.shapeNames[name] ?? '');
    const made = thingsOf(editor.now());
    const [first] = made;
    expect(first?.kind).toBe('shape');
    const again = thingsOf(await readDrawio(writeDrawio(editor.now())));
    const known = (things: typeof made): unknown[] =>
      things.map((thing) => ({ ...thing, kept: undefined }));
    expect(known(again)).toEqual(known(made));
  });
  test('a class has a title, fields and methods, which move with it', async () => {
    const editor = await open({ diagram: newDiagram() });
    await click('Class');
    const [lane, ...rows] = thingsOf(editor.now());
    expect(lane).toMatchObject({ shape: 'swimlane', container: true, params: { startSize: 26 } });
    expect(rows.map(({ parent }) => parent)).toEqual([lane?.id, lane?.id, lane?.id]);
    expect(rows.map(({ text }) => plain(text))).toEqual(['+ field: type', '', '+ method(): type']);
  });
});

describe('looking for a shape', () => {
  const kinds = (): HTMLElement[] =>
    all('aside summary').filter((el) =>
      Object.values(wordsOf('en', undefined).shapeKinds).includes(el.textContent),
    );
  const [en, ja] = [wordsOf('en', undefined), wordsOf('ja', undefined)];
  test('by its name, by what it is used for, and in English in any language', () => {
    expect(shapesFor('decision', en)).toEqual(['rhombus']);
    expect(shapesFor('  ARROW double ', en)).toEqual(['doubleArrow']);
    expect(shapesFor('データベース', ja)).toEqual(['cylinder', 'netDatabaseServer']);
    expect(shapesFor('ﾗｲﾌﾗｲﾝ', ja)).toEqual(['umlLifeline']);
    expect(shapesFor('lifeline', ja)).toEqual(['umlLifeline']);
    expect(shapesFor('undefined', en)).toEqual([]);
  });
  test('what is found takes the place of the kinds, until the field is empty', async () => {
    const editor = await open({ diagram: newDiagram() });
    const field = one('[aria-label="Find a shape"]');
    const type = async (text: string): Promise<void> => {
      if (field instanceof HTMLInputElement) field.value = text;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      await flush();
    };
    expect(kinds()).toHaveLength(OFFERED.length);
    await type('envelope');
    await waitFor(() => kinds().length === 0);
    expect(titles()).toContain('Envelope');
    expect(titles()).not.toContain('Rectangle');
    await click('Envelope');
    expect(thingsOf(editor.now())).toMatchObject([{ shape: 'message' }]);
    await type('nothing like it');
    await waitFor(() => all('aside [role="status"]')[0]?.textContent !== '');
    await type('');
    await waitFor(() => kinds().length === OFFERED.length);
  });
});

test('the signs of the flowchart library are known, and one that is not stays a name', async () => {
  const read = async (style: string): Promise<Shape> =>
    shape(await readDrawio(fileOf(cells(vertex('v', '', style, 'width="80" height="40"')))), 'v');
  const signs = ['decision', 'or', 'transfer'].map((name) =>
    read(`shape=mxgraph.flowchart.${name};`),
  );
  const known = await Promise.all(signs);
  expect(known.map((sign) => sign.shape)).toEqual([
    'rhombus',
    'orEllipse',
    'mxgraph.flowchart.transfer',
  ]);
  // The tab of a folder is on its right when a file says nothing
  const folders = ['', 'tabPosition=left;'].map((tab) => read(`shape=folder;${tab}`));
  const tabs = await Promise.all(folders);
  expect(tabs.map((folder) => folder.params)).toEqual([{ tabOnRight: 1 }, {}]);
});

describe('a lifeline', () => {
  const SIZE = 'width="100" height="300"';
  const STYLE = 'shape=umlLifeline;size=40;';
  const two = async () => {
    const file = fileOf(
      cells(
        vertex('a', '', STYLE, `x="0" y="0" ${SIZE}`) +
          vertex('b', '', STYLE, `x="200" y="0" ${SIZE}`),
      ),
    );
    const { pages } = await readDrawio(file);
    const [page] = pages;
    if (page === undefined) throw new Error('no page');
    return sceneOf(page, { measure: guessed, live: false });
  };
  const near = { near: 5, grid: 10 };
  test('takes a line at the height where it is let go, and on its head as a whole', async () => {
    const scene = await two();
    expect(aimAt(scene, { x: 230, y: 118 }, near).end).toEqual(endAt('b', { x: 0.5, y: 0.4 }));
    expect(aimAt(scene, { x: 220, y: 20 }, near).end).toEqual(endAt('b'));
  });
  test('a message goes straight from stem to stem, to the right and to the left', async () => {
    const scene = await two();
    const at = { x: 0.5, y: 0.4 };
    const way = (from: string, to: string, low = at) =>
      routeOf(newLine('1', endAt(from, at), endAt(to, low), 'orthogonal'), (id) =>
        scene.placed.get(id),
      );
    const [left, right] = [
      { x: 50, y: 120 },
      { x: 250, y: 120 },
    ];
    expect(way('a', 'b')).toEqual([left, right]);
    expect(way('b', 'a')).toEqual([right, left]);
    // To itself: out to one side and back
    const own = way('a', 'a', { x: 0.5, y: 0.5 });
    expect(own).toHaveLength(4);
    expect(own[0]).toEqual(left);
    expect(own.at(-1)).toEqual({ x: 50, y: 150 });
  });
});
