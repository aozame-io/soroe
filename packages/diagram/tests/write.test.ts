/** What each kind of edit writes into a file, and that it is read back. */
import { expect, test } from 'bun:test';

import { placedAt } from '../src/editor/sizes';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import type { Thing } from '../src/model';
import { BOX, cells, fileOf, PAIR, vertex } from './samples';

/** Changes every thing of a file, and gives the new file with what is read from it. */
async function changed(
  inside: string,
  change: (thing: Thing) => Thing,
): Promise<{ out: string; find: (id: string) => Thing | undefined }> {
  const { pages, kept } = await readDrawio(fileOf(cells(inside)));
  const [page] = pages;
  if (page === undefined) throw new Error('no page');
  const out = writeDrawio({ kept, pages: [{ ...page, things: page.things.map(change) }] });
  const back = await readDrawio(out);
  return { out, find: (id) => back.pages[0]?.things.find((thing) => thing.id === id) };
}

test('another form takes the name of the old one along, and the look stays', async () => {
  const inside = vertex('s', '', 'shape=cylinder3;size=15;fillColor=#ff0000;foo=bar;', BOX);
  const { out, find } = await changed(inside, (thing) =>
    thing.kind === 'shape' ? { ...thing, shape: 'ellipse', params: {} } : thing,
  );
  expect(find('s')).toMatchObject({ shape: 'ellipse', look: { fill: '#ff0000' } });
  expect(out).not.toContain('cylinder3');
  expect(out).toContain('foo=bar;');
});
test('the space around a text', async () => {
  const inset = { top: 1, right: 2, bottom: 3, left: 4 };
  const { find } = await changed(vertex('s', '', 'spacing=4;', BOX), (thing) =>
    thing.kind === 'shape' ? { ...thing, textLook: { ...thing.textLook, inset } } : thing,
  );
  expect(find('s')).toMatchObject({ textLook: { inset } });
});
test('a text on a line is moved along it, and a layer is locked', async () => {
  const label = `<mxCell id="t" value="1" style="edgeLabel;" vertex="1" parent="l"><mxGeometry x="-1" relative="1" as="geometry"/></mxCell>`;
  const { find } = await changed(PAIR + label, (thing) => {
    if (thing.kind === 'layer') return { ...thing, locked: thing.id === '1' };
    if (thing.kind === 'line')
      return { ...thing, textAt: { x: 0.5, y: 4 }, textBy: { x: 3, y: 5 } };
    return thing.id === 't'
      ? { ...thing, placed: { x: 0.25, y: 0 }, box: { ...thing.box, x: 7 } }
      : thing;
  });
  expect(find('1')).toMatchObject({ locked: true });
  expect(find('l')).toMatchObject({ textAt: { x: 0.5, y: 4 }, textBy: { x: 3, y: 5 } });
  expect(find('t')).toMatchObject({ placed: { x: 0.25, y: 0 }, box: { x: 7 } });
});
test('a mark that has no name in XML is written as a number', async () => {
  const { find } = await changed(
    vertex('s', 'a&#x1F600;&#66;&apos;&unknown;', '', BOX),
    (thing) => thing,
  );
  expect(find('s')?.text).toEqual([{ text: "a😀B'&unknown;" }]);
});

test('a line in a group grows with it, its points and free ends too', async () => {
  const line = `<mxCell id="n" style="" edge="1" parent="g"><mxGeometry relative="1" as="geometry"><mxPoint x="10" y="10" as="sourcePoint"/><mxPoint x="50" y="20" as="targetPoint"/><Array as="points"><mxPoint x="30" y="5"/></Array></mxGeometry></mxCell>`;
  const within = (parent: string, cell: string): string =>
    cell.replace('parent="1"', `parent="${parent}"`);
  const nested = within('g', vertex('h', '', 'group', 'x="0" y="0" width="50" height="50"'));
  const inner = within('h', vertex('i', '', '', 'x="5" y="5" width="10" height="10"'));
  const group = vertex('g', '', 'group', 'width="100" height="100"');
  const { pages } = await readDrawio(cells(group + line + nested + inner));
  const things = pages.flatMap(
    (page) => placedAt(page, new Map([['g', { x: 0, y: 0, width: 200, height: 300 }]])).things,
  );
  expect(things.find(({ id }) => id === 'n')).toMatchObject({
    from: { point: { x: 20, y: 30 } },
    to: { point: { x: 100, y: 60 } },
    via: [{ x: 60, y: 15 }],
  });
  expect(things.find(({ id }) => id === 'i')).toMatchObject({
    box: { x: 10, y: 15, width: 20, height: 30 },
  });
});
test('what is no cell stays when the cells around it are taken away or copied', async () => {
  const strange = '<odd n="1"/>';
  const inside = `${vertex('s', '', '', BOX)}${strange}${vertex('t', '', '', BOX)}`;
  const { pages, kept } = await readDrawio(fileOf(cells(inside)));
  const [page] = pages;
  if (page === undefined) throw new Error('no page');
  const written = (things: readonly Thing[]): string[] =>
    [
      ...writeDrawio({ kept, pages: [{ ...page, things }] }).matchAll(
        /<mxCell[^>]* id="(\w+)"|<odd/gu,
      ),
    ].map(([all, id]) => id ?? all);
  expect(written(page.things.filter(({ id }) => id !== 's'))).toEqual(['0', '1', '<odd', 't']);
  const copies = page.things.flatMap((thing) =>
    thing.id === 's' ? [thing, { ...thing, id: 'copy' }] : [thing],
  );
  expect(written(copies)).toEqual(['0', '1', 's', '<odd', 'copy', 't']);
});
