/** `.drawio` files: what is read from them, and that nothing in them is lost when they are written again. */
import { describe, expect, test } from 'bun:test';

import { withLook, withText } from '../src/editor/edits';
import { DiagramError } from '../src/file/error';
import { newShape } from '../src/file/fresh';
import { readHtml, writeHtml } from '../src/file/html';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import { parseXml, writeXml } from '../src/file/xml';
import { newDiagram, plain, type Diagram, type Line, type Page, type Shape } from '../src/model';
import { BOX, cells, fileOf, packed, PAIR, vertex } from './samples';

const pageOf = (diagram: Diagram, at = 0): Page => {
  const page = diagram.pages[at];
  if (page === undefined) throw new Error('no such page');
  return page;
};
async function shapeOf(style: string, value = '', more = ''): Promise<Shape> {
  const read = await readDrawio(cells(vertex('s', value, style, BOX, more)));
  const shape = pageOf(read).things.find((thing) => thing.id === 's');
  if (shape?.kind !== 'shape') throw new Error('no shape');
  return shape;
}
const edited = (diagram: Diagram, change: (page: Page) => Page): string =>
  writeDrawio({ ...diagram, pages: [change(pageOf(diagram)), ...diagram.pages.slice(1)] });

describe('reading', () => {
  test('shapes, their text and the lines between them', async () => {
    const { things } = pageOf(await readDrawio(fileOf(cells(PAIR))));
    expect(things.map((thing) => [thing.kind, plain(thing.text)])).toEqual([
      ['layer', ''],
      ['layer', ''],
      ['shape', 'One'],
      ['shape', 'Two'],
      ['line', 'goes'],
    ]);
    const [one, two, line] = things.slice(2);
    expect(one).toMatchObject({ shape: 'rectangle', look: { rounded: true, fill: '#ffffff' } });
    expect(two).toMatchObject({ shape: 'ellipse', look: { fill: '#d6e8fb' } });
    expect(line).toMatchObject({ from: { thing: 'a' }, to: { thing: 'b' }, route: 'orthogonal' });
  });
  test('the short form of a page is the same page', async () => {
    const [short, long] = await Promise.all([
      readDrawio(fileOf(packed(cells(PAIR)))),
      readDrawio(fileOf(cells(PAIR))),
    ]);
    expect(pageOf(short).things).toEqual(pageOf(long).things);
  });
  test('a page alone, a picture with its drawing in it, and an empty text', async () => {
    expect(pageOf(await readDrawio(cells(PAIR))).things).toHaveLength(5);
    const svg = `<svg content="${fileOf(cells(PAIR)).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')}"/>`;
    expect(pageOf(await readDrawio(svg)).things).toHaveLength(5);
    expect(pageOf(await readDrawio('  ')).things).toHaveLength(1);
  });
  test.each(['<html/>', '<svg/>', 'not a drawing', '<mxfile><diagram></mxfile>', fileOf('%%%')])(
    'says so when it is none: %s',
    async (text) => {
      expect(await readDrawio(text).catch((error: unknown) => error)).toBeInstanceOf(DiagramError);
    },
  );
  test('the look of a shape', async () => {
    expect(
      await shapeOf(
        'fillColor=none;strokeColor=#ff0000;strokeWidth=3;dashed=1;opacity=50;rotation=30;fontStyle=5;fontSize=20;align=left;verticalAlign=top;spacing=10;',
      ),
    ).toMatchObject({
      rotation: 30,
      look: { fill: undefined, stroke: '#ff0000', strokeWidth: 3, dash: [3, 3], opacity: 0.5 },
      textLook: {
        bold: true,
        italic: false,
        underline: true,
        size: 20,
        align: 'left',
        valign: 'top',
      },
    });
  });
  test('a color that would fetch something is none, and only a picture that is in the file is shown', async () => {
    const shape = await shapeOf(
      'fillColor=url(https://example.com/x);strokeColor=light-dark(#112233,#ffffff);',
    );
    expect(shape.look).toMatchObject({ fill: undefined, stroke: '#112233' });
    const far = await shapeOf('shape=image;image=https://example.com/a.png;');
    expect(far.image).toBeUndefined();
    const own = await shapeOf('shape=image;image=data:image/png,iVBOR;');
    expect(own.image).toBe('data:image/png;base64,iVBOR');
  });
  test('two things of one id are told apart, and data around a cell is kept', async () => {
    const twice = vertex('s', 'a', '', BOX) + vertex('s', 'b', '', BOX);
    const { things } = pageOf(await readDrawio(cells(twice)));
    expect(new Set(things.map((thing) => thing.id)).size).toBe(4);
    const data = `<object label="Shop" owner="Ann" id="s"><mxCell style="" vertex="1" parent="1"><mxGeometry ${BOX} as="geometry"/></mxCell></object>`;
    const diagram = await readDrawio(cells(data));
    expect(plain(pageOf(diagram).things[2]?.text ?? [])).toBe('Shop');
    const out = edited(diagram, (page) => withText(page, 's', [{ text: 'Store' }]));
    expect(out).toContain('label="Store" owner="Ann" id="s"');
  });
});

describe('rich text', () => {
  test.each([
    ['a <b>b</b> c', [{ text: 'a ' }, { text: 'b', bold: true }, { text: ' c' }]],
    ['one<br>two', [{ text: 'one\ntwo' }]],
    ['<div>one</div><div>two</div>', [{ text: 'one\ntwo' }]],
    ['<font color="#ff0000">x</font>', [{ text: 'x', color: '#ff0000' }]],
    ['a<script>alert(1)</script>b', [{ text: 'ab' }]],
    ['1 &lt; 2 &amp; 3', [{ text: '1 < 2 & 3' }]],
  ])('%s', (html, runs) => {
    expect(readHtml(html)).toEqual(runs);
    expect(readHtml(writeHtml(runs))).toEqual(runs);
  });
  test('what is typed is text, not a tag', () => {
    expect(writeHtml([{ text: '<img src=x onerror=alert(1)>' }])).toBe(
      '&lt;img src=x onerror=alert(1)&gt;',
    );
  });
});

describe('writing', () => {
  test('a file that was not changed comes out as it was, with what we do not know', async () => {
    const inside =
      PAIR +
      vertex('u', '', 'shape=mxgraph.something.odd;foo=bar;html=1;sketch=1;', BOX, ' custom="1"');
    const file = fileOf(cells(inside), cells(''));
    const out = writeDrawio(await readDrawio(file));
    expect(writeXml(parseXml(out.replaceAll('>\n<', '><')))).toBe(writeXml(parseXml(file)));
  });
  test('an edit changes only what it is about', async () => {
    const odd = 'shape=mxgraph.something.odd;foo=bar;fillColor=#ffffff;html=1;';
    const diagram = await readDrawio(fileOf(cells(vertex('u', 'x', odd, BOX))));
    const out = edited(diagram, (page) => withLook(page, ['u'], { fill: '#00ff00' }));
    expect(out).toContain(`style="${odd.replace('#ffffff', '#00ff00')}"`);
    expect(out).toContain('extra="kept"');
    expect(out).toContain('math="1"');
  });
  test('a new drawing with a new shape is read back the same', async () => {
    const empty = newDiagram('First');
    const page = pageOf(empty);
    const layer = page.things[0]?.id ?? '';
    const shape = {
      ...newShape('cylinder', layer, { x: 10, y: 20, width: 60, height: 80 }),
      rotation: 45,
    };
    const file = writeDrawio({ ...empty, pages: [{ ...page, things: [...page.things, shape] }] });
    const back = pageOf(await readDrawio(file));
    expect(back.name).toBe('First');
    expect(back.things.at(-1)).toMatchObject({
      shape: 'cylinder',
      rotation: 45,
      box: shape.box,
      look: shape.look,
      textLook: shape.textLook,
    });
    expect(writeDrawio(await readDrawio(file))).toBe(file);
  });
  test('the end of a line that was let go, its points and its arrows', async () => {
    const diagram = await readDrawio(fileOf(cells(PAIR)));
    const change = (page: Page): Page => ({
      ...page,
      things: page.things.map((thing) =>
        thing.kind === 'line'
          ? {
              ...thing,
              to: { thing: undefined, at: undefined, point: { x: 500, y: 200 } },
              via: [{ x: 250, y: 70 }],
              start: { head: 'diamond', size: 8, filled: false },
            }
          : thing,
      ),
    });
    const back = pageOf(await readDrawio(edited(diagram, change)));
    const line = back.things.find((thing): thing is Line => thing.kind === 'line');
    expect(line).toMatchObject({
      from: { thing: 'a' },
      to: { thing: undefined, point: { x: 500, y: 200 } },
      via: [{ x: 250, y: 70 }],
      start: { head: 'diamond', size: 8, filled: false },
    });
  });
});
