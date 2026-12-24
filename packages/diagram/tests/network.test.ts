/** The devices of a network: what files say of them, and what is drawn. */
import { expect, test } from 'bun:test';

import { drawSvg } from '../src/draw/svg';
import { sizeOf } from '../src/editor/newShapes';
import { styleOfNew } from '../src/file/names';
import { NETWORK_STYLES } from '../src/file/networkNames';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import type { Diagram, Shape } from '../src/model';
import { OFFERED } from '../src/offered';
import { formOf } from '../src/shapes/forms';
import { DEVICES } from '../src/shapes/networkForms';
import { flattened } from '../src/shapes/path';
import { cells, fileOf, vertex } from './samples';

const BOX = 'x="0" y="0" width="100" height="80"';
const read = (style: string): Promise<Diagram> =>
  readDrawio(fileOf(cells(vertex('a', 'One', style, BOX))));
function shapeIn({ pages }: Diagram): Shape {
  const found = pages[0]?.things.find(({ id }) => id === 'a');
  if (found?.kind !== 'shape') throw new Error('no shape');
  return found;
}
const NAMES = Object.keys(DEVICES);

test('every device is in the list, and has a name to be written with', () => {
  const offered = OFFERED.find(([kind]) => kind === 'network')?.[1] ?? [];
  expect(offered.toSorted()).toEqual(NAMES.toSorted());
  expect(Object.keys(NETWORK_STYLES).toSorted()).toEqual(NAMES.toSorted());
});
test.each(NAMES)('%s is read again from the style it is written with', async (name) => {
  expect(shapeIn(await read(styleOfNew(name))).shape).toBe(name);
});
test.each(NAMES)('%s stays in its box', (name) => {
  const { width, height } = sizeOf(name);
  const form = formOf(name);
  const paths = [
    form.outline(width, height, {}),
    ...(form.on?.(width, height, {}) ?? []).map(({ path }) => path),
  ];
  // A curve may reach a little further than the box, but not so far that it is seen
  for (const { x, y } of paths.flatMap(flattened)) {
    expect(x).toBeGreaterThanOrEqual(-1);
    expect(x).toBeLessThanOrEqual(width + 1);
    expect(y).toBeGreaterThanOrEqual(-1);
    expect(y).toBeLessThanOrEqual(height + 1);
  }
});
test('every device looks different', async () => {
  const seen = await Promise.all(NAMES.map(async (name) => drawSvg(await read(styleOfNew(name)))));
  expect(new Set(seen).size).toBe(NAMES.length);
});

test.each([
  ['shape=mxgraph.networks.user_female;', 'netUser'],
  ['shape=mxgraph.networks.wireless_modem;', 'netWireless'],
  ['shape=mxgraph.networks.cloud;', 'cloud'],
  ['shape=mxgraph.networks2.icon;network2Icon=mxgraph.networks2.router;', 'netRouter'],
  ['shape=mxgraph.networks2.icon;network2Icon=mxgraph.networks2.cctv;', 'netCamera'],
])('%s of a file is drawn as %s, and written as it was', async (style, name) => {
  const diagram = await read(style);
  expect(shapeIn(diagram).shape).toBe(name);
  expect(writeDrawio(diagram)).toContain(style);
});
test('a device that is not known is a rectangle, and keeps its name', async () => {
  const style = 'shape=mxgraph.networks2.icon;network2Icon=mxgraph.networks2.toString;';
  const diagram = await read(style);
  expect(formOf(shapeIn(diagram).shape)).toBe(formOf('rectangle'));
  expect(writeDrawio(diagram)).toContain(style);
});
test('a line ends beside the box, also where the picture is narrower', async () => {
  const tower = shapeIn(await read(styleOfNew('netTower')));
  const xs = (formOf(tower.shape).edge?.(80, 100, {}) ?? []).flatMap((move) =>
    move.by === 'close' ? [] : [move.to.x],
  );
  expect([Math.min(...xs), Math.max(...xs)]).toEqual([0, 80]);
});
