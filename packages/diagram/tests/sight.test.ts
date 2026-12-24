/** A drawing of many shapes: only those around what is in sight are on the page. */
import { afterEach, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all } from '../../../tests/stage';
import { readDrawio } from '../src/file/read';
import { canvas, clear, key, open, said, shape, thing } from './editorStage';
import { cells, fileOf, vertex } from './samples';

setupDom();
afterEach(clear);

const COUNT = 400;
const long = (more = ''): string =>
  fileOf(
    cells(
      Array.from({ length: COUNT }, (_, i) =>
        vertex(
          `v${String(i)}`,
          String(i),
          '',
          `x="${String(i * 100)}" y="0" width="80" height="40"`,
        ),
      ).join('') + more,
    ),
  );
const drawn = (): number => all('[data-thing]').length;

test('scrolling brings shapes in and leaves others behind', async () => {
  await open({ diagram: await readDrawio(long()) });
  // It opens at the smallest scale, 800 pixels wide: 8,000 of 40,000, and as much again around it
  const first = drawn();
  expect(first).toBeGreaterThan(80);
  expect(first).toBeLessThan(200);
  const before = all('[data-thing]').map((one) => one.dataset['thing']);
  canvas().dispatchEvent(
    new WheelEvent('wheel', { deltaX: 1500, bubbles: true, cancelable: true }),
  );
  await flush();
  const after = all('[data-thing]').map((one) => one.dataset['thing']);
  expect(after).not.toEqual(before);
  expect(drawn()).toBeLessThan(200);
});

test('a line is drawn between two shapes that are both out of sight', async () => {
  const line = `<mxCell id="l" edge="1" parent="1" source="v0" target="v399"><mxGeometry relative="1" as="geometry"/></mxCell>`;
  // It opens on the middle of the row
  await open({ diagram: await readDrawio(long(line)) });
  const now = all('[data-thing]').map((one) => one.dataset['thing']);
  expect(now).toContain('l');
  expect(now).not.toContain('v0');
  expect(now).not.toContain('v399');
});

test('all are chosen and moved, also those that are out of sight', async () => {
  const editor = await open({ diagram: await readDrawio(long()) });
  canvas().focus();
  await key('a', { ctrlKey: true });
  expect(said()).toBe(`${String(COUNT)} selected`);
  expect(all('[data-part="frame"]').length).toBe(drawn());
  await key('ArrowDown');
  for (const id of ['v0', 'v399']) expect(shape(editor.now(), id).box.y).toBe(10);
  const [one] = all('[data-thing]');
  expect(thing(one?.dataset['thing'] ?? '').getAttribute('transform')).toEndWith(' 10)');
});
