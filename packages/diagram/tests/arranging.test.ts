/** Lining up, grouping and locking, by the buttons and by the keys. */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { readDrawio } from '../src/file/read';
import type { Diagram } from '../src/model';
import { canvas, clear, click, key, open, press, shape, thing, thingsOf } from './editorStage';
import { cells, fileOf, vertex } from './samples';

setupDom();
let row: Diagram;
beforeAll(async () => {
  const places = ['x="40" y="40"', 'x="200" y="100"', 'x="500" y="200"'];
  row = await readDrawio(
    fileOf(
      cells(
        places
          .map((at, i) =>
            vertex(`s${String(i)}`, '', '', `${at} width="${String(100 + i * 20)}" height="40"`),
          )
          .join(''),
      ),
    ),
  );
});
afterEach(clear);

const item = async (title: string): Promise<void> => {
  await click('Order and groups');
  await click(title);
};
const items = (): string[] => all('[role="menuitem"]').map((el) => el.textContent.trim());
const chooseAll = async (): Promise<void> => {
  canvas().focus();
  await key('a', { ctrlKey: true });
};

test('the buttons line up what is chosen, each as one step', async () => {
  const editor = await open({ diagram: row });
  await press(thing('s0'), 60, 60);
  expect(all('[aria-label="Line up"]')).toEqual([]);
  await chooseAll();
  const places = (): number[][] =>
    ['s0', 's1', 's2'].map((id) => {
      const { box } = shape(editor.now(), id);
      return [box.x, box.y, box.width];
    });
  await click('Align top edges');
  expect(places().map(([, y]) => y)).toEqual([40, 40, 40]);
  await click('Same gaps across');
  expect(places().map(([x]) => x)).toEqual([40, 260, 500]);
  await click('Same width');
  expect(places().map((place) => place[2])).toEqual([140, 140, 140]);
  await click('Undo');
  await click('Undo');
  await click('Undo');
  expect(places()).toEqual([
    [40, 40, 100],
    [200, 100, 120],
    [500, 200, 140],
  ]);
});
test('the buttons for the other axis', async () => {
  const editor = await open({ diagram: row });
  await chooseAll();
  const now = (what: 'y' | 'height'): number[] =>
    ['s0', 's1', 's2'].map((id) => shape(editor.now(), id).box[what]);
  await click('Same gaps down');
  expect(now('y')).toEqual([40, 120, 200]);
  // They are all as high as each other already
  await click('Same height');
  expect(now('height')).toEqual([40, 40, 40]);
  expect(editor.edits()).toBe(1);
});
test('two have no gaps to share out', async () => {
  await open({ diagram: row });
  await press(thing('s0'), 60, 60);
  await press(thing('s1'), 220, 120, { shiftKey: true });
  expect(one('[aria-label="Same gaps across"]')).toHaveProperty('disabled', true);
  expect(one('[aria-label="Align left edges"]')).toHaveProperty('disabled', false);
});
test('Ctrl+G makes a group that is chosen as one, Ctrl+Shift+U takes it apart', async () => {
  const editor = await open({ diagram: row });
  await chooseAll();
  expect(await key('g', { ctrlKey: true })).toBe(true);
  expect(thingsOf(editor.now()).filter(({ kind }) => kind === 'shape')).toHaveLength(4);
  await key('Escape');
  await press(thing('s0'), 60, 60);
  await key('ArrowRight');
  expect(shape(editor.now(), 's0').box.x).toBe(0);
  expect(await key('U', { ctrlKey: true, shiftKey: true })).toBe(true);
  expect(['s0', 's1', 's2'].map((id) => shape(editor.now(), id).box.x)).toEqual([50, 210, 510]);
});
test('what is locked cannot be chosen until everything is unlocked', async () => {
  const editor = await open({ diagram: row });
  await press(thing('s0'), 60, 60);
  await key('l', { ctrlKey: true });
  expect(shape(editor.now(), 's0').locked).toBe(true);
  await press(thing('s0'), 60, 60);
  await key('ArrowRight');
  expect(shape(editor.now(), 's0').box.x).toBe(40);
  await item('Unlock everything');
  await press(thing('s0'), 60, 60);
  await key('ArrowRight');
  expect(shape(editor.now(), 's0').box.x).toBe(50);
});
test('the menu offers only what can be done', async () => {
  await open({ diagram: row });
  await click('Order and groups');
  for (const title of ['Group', 'Ungroup', 'Lock', 'Unlock everything'])
    expect(items()).not.toContain(title);
  await key('Escape');
  await chooseAll();
  await item('Group');
  await flush();
  await click('Order and groups');
  expect(items()).toContain('Ungroup');
});
