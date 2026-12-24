/** The buttons that arrange by the lines: what they take, and that each is one step. */
import { afterEach, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { all } from '../../../tests/stage';
import { newLine, newShape } from '../src/file/fresh';
import { endAt, newDiagram, type Diagram, type Shape } from '../src/model';
import { canvas, clear, click, key, open, press, shape, thing } from './editorStage';

setupDom();
afterEach(clear);

const made = (id: string, x: number, y: number, change: Partial<Shape> = {}): Shape => ({
  ...newShape('rectangle', '1', { x, y, width: 80, height: 40 }),
  id,
  ...change,
});
function drawing(): Diagram {
  const diagram = newDiagram('One');
  const [first] = diagram.pages;
  if (first === undefined) throw new Error('a new drawing has a page');
  // The layer gets a name that the things can say
  const layers = first.things.map((layer) => ({ ...layer, id: '1' }));
  const things = [
    made('a', 40, 40),
    made('b', 60, 60),
    made('fixed', 700, 40, { locked: true }),
    made('box', 40, 200, {
      container: true,
      box: { x: 40, y: 200, width: 400, height: 300 },
    }),
    made('c', 10, 50, { parent: 'box' }),
    made('d', 10, 60, { parent: 'box' }),
    { ...newLine('1', endAt('a'), endAt('b'), 'around'), id: 'ab' },
    { ...newLine('box', endAt('c'), endAt('d'), 'around'), id: 'cd' },
  ];
  return { ...diagram, pages: [{ ...first, things: [...layers, ...things] }] };
}
const isOffered = (): boolean => all('[aria-label="Arrange by the lines"]').length > 0;

test('with nothing chosen the whole layer is arranged, and undone at once', async () => {
  const editor = await open({ diagram: drawing() });
  const places = (): number[][] =>
    ['a', 'b', 'fixed', 'c'].map((id) => {
      const { box } = shape(editor.now(), id);
      return [box.x, box.y];
    });
  const before = places();
  await click('Flow to the right');
  const [a, b, fixed, c] = places();
  expect(b).toEqual([(a?.[0] ?? 0) + 140, a?.[1] ?? 0]);
  // What is locked stays, and what lies in a container goes along with it
  expect([fixed, c]).toEqual([before[2], before[3]]);
  await click('Undo');
  expect(places()).toEqual(before);
});
test('with a container chosen, what lies in it is arranged', async () => {
  const editor = await open({ diagram: drawing() });
  await press(thing('box'), 400, 480);
  await click('Flow down');
  const [c, d, box] = ['c', 'd', 'box'].map((id) => shape(editor.now(), id).box);
  expect(c).toMatchObject({ x: 10, y: 50 });
  expect(d).toMatchObject({ x: 10, y: 150 });
  expect(box).toMatchObject({ x: 40, y: 200, width: 400, height: 300 });
});
test('two chosen ones go apart, and one alone gets no buttons', async () => {
  const editor = await open({ diagram: drawing() });
  await press(thing('a'), 45, 45);
  expect(isOffered()).toBe(false);
  canvas().focus();
  await key('a', { ctrlKey: true });
  expect(isOffered()).toBe(true);
  await click('Move apart what overlaps');
  const [a, b] = ['a', 'b'].map((id) => shape(editor.now(), id).box);
  expect((b?.y ?? 0) - (a?.y ?? 0)).toBeGreaterThanOrEqual(50);
});
