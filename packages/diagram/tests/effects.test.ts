/** The hand-drawn look, and what moves along lines. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { drawSvg } from '../src/draw/svg';
import { patched, withLine } from '../src/editor/edits';
import { withTableLook } from '../src/editor/tableLooks';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import { SKETCH_FILLS, type Diagram, type Line, type Page, type Sketch } from '../src/model';
import { canvas, clear, click, open, press, shape, thing, thingsOf } from './editorStage';
import { BOX, cells, fileOf, vertex } from './samples';

setupDom();
afterEach(clear);

const box = (style: string): Promise<Diagram> =>
  readDrawio(fileOf(cells(vertex('a', 'One', `html=1;${style}`, BOX))));
const pair = (style: string): Promise<Diagram> =>
  readDrawio(
    fileOf(
      cells(
        [
          vertex('a', 'One', 'html=1;', BOX),
          vertex('b', 'Two', 'html=1;', 'x="300" y="0" width="80" height="40"'),
          `<mxCell id="l" value="" style="html=1;edgeStyle=none;${style}" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell>`,
        ].join(''),
      ),
    ),
  );
const pathsIn = (svg: string): string[] => svg.match(/<path[^>]*>/gu) ?? [];
const changed = (diagram: Diagram, change: (page: Page) => Page): Diagram => ({
  ...diagram,
  pages: diagram.pages.map(change),
});
function lineOf(diagram: Diagram): Line {
  const found = thingsOf(diagram).find(({ kind }) => kind === 'line');
  if (found?.kind !== 'line') throw new Error('no line');
  return found;
}
async function pick(label: string, value: string): Promise<void> {
  const row = all('label').find((each) => each.textContent.startsWith(label));
  const field = row?.querySelector('select') ?? all(`select[aria-label="${label}"]`)[0];
  if (!(field instanceof HTMLSelectElement)) throw new TypeError(`no choice ${label}`);
  field.value = value;
  field.dispatchEvent(new Event('change', { bubbles: true }));
  await flush();
}
async function check(label: string): Promise<void> {
  const row = all('label').find((each) => each.textContent.trim() === label);
  const field = row?.querySelector('input');
  if (!(field instanceof HTMLInputElement)) throw new TypeError(`no box ${label}`);
  field.click();
  await flush();
}

describe('a shape drawn by hand', () => {
  test('is read with what the file says of it', async () => {
    const said =
      'sketch=1;fillStyle=dots;hachureGap=10;hachureAngle=0;fillWeight=3;jiggle=2;curveFitting=1;';
    const { sketch } = shape(await box(said), 'a').look;
    expect(sketch).toEqual({ fill: 'dots', gap: 10, angle: 0, weight: 3, jiggle: 2 });
    const usual: Sketch = { fill: 'hachure' };
    expect(shape(await box('sketch=1;fillStyle=auto;hachureGap=-1;'), 'a').look.sketch).toEqual(
      usual,
    );
    expect(shape(await box('sketch=0;fillStyle=dots;'), 'a').look.sketch).toBeUndefined();
  });
  test('is written as the style of diagrams.net, and taken back', async () => {
    const on = changed(await box('fillColor=#ffcc99;'), (page) =>
      withTableLook(page, ['a'], { sketch: { fill: 'zigzag', gap: 6 } }),
    );
    const file = writeDrawio(on);
    expect(file).toContain('sketch=1;fillStyle=zigzag;hachureGap=6;');
    const again = await readDrawio(file);
    expect(shape(again, 'a').look).toEqual(shape(on, 'a').look);
    const off = writeDrawio(
      changed(again, (page) => withTableLook(page, ['a'], { sketch: undefined })),
    );
    expect(off).toContain('sketch=0;');
    expect(off).not.toContain('fillStyle');
  });
  test('is the same each time, and another thing gets other strokes', async () => {
    const [first, again] = [await box('sketch=1;'), await box('sketch=1;')].map((it) =>
      drawSvg(it),
    );
    expect(first).toBe(again ?? '');
    const other = changed(await box('sketch=1;'), (page) =>
      patched(page, ['a'], (it) => ({ ...it, id: 'other' })),
    );
    expect(drawSvg(other)).not.toBe(first ?? '');
  });
  test('has its outline drawn twice, and lines in the color of the filling', async () => {
    const [filling, outline] = pathsIn(
      drawSvg(await box('sketch=1;fillColor=#ffcc99;strokeColor=#333333;strokeWidth=4;')),
    );
    expect(filling).toContain('fill="none" stroke="#ffcc99" stroke-width="2"');
    expect(outline).toContain('stroke="#333333" stroke-width="4"');
    expect(outline?.match(/M/gu)).toHaveLength(2);
    // Four sides, twice
    expect(outline?.match(/C/gu)).toHaveLength(8);
  });
  test.each([...SKETCH_FILLS])('can be filled with %s', async (fill) => {
    const [filling = '', outline] = pathsIn(
      drawSvg(await box(`sketch=1;fillStyle=${fill};fillColor=#ffcc99;`)),
    );
    expect(filling).toContain(fill === 'solid' ? 'fill="#ffcc99"' : 'stroke="#ffcc99"');
    expect(outline).toContain('stroke="#000000"');
    const places = [...filling.matchAll(/(?<x>-?[\d.]+) (?<y>-?[\d.]+)/gu)].map(({ groups }) => [
      Number(groups?.['x']),
      Number(groups?.['y']),
    ]);
    expect(places.length).toBeGreaterThan(3);
    // Of BOX, with a little room for the hand
    for (const [x = 0, y = 0] of places) {
      expect(x).toBeWithin(-5, 125.01);
      expect(y).toBeWithin(-5, 65.01);
    }
  });
  test('without a shaking hand every stroke is straight', async () => {
    const [, outline] = pathsIn(drawSvg(await box('sketch=1;jiggle=0;')));
    const corners = [...(outline?.matchAll(/(?<x>-?[\d.]+) (?<y>-?[\d.]+)(?=[CM"])/gu) ?? [])];
    expect(new Set(corners.map(([place]) => place))).toEqual(
      new Set(['0 0', '120 0', '120 60', '0 60']),
    );
  });
  test.each(['hachure', 'dots', 'zigzag-line'])(
    'asks for no more strokes than can be seen, whatever the file says: %s',
    async (fill) => {
      const size = 'x="0" y="0" width="90000" height="90000"';
      const style = `sketch=1;hachureGap=0.0001;fillStyle=${fill};`;
      const diagram = await readDrawio(fileOf(cells(vertex('a', '', style, size))));
      expect(drawSvg(diagram).length).toBeLessThan(1_500_000);
    },
  );
  test('keeps its shadow in dark colors, and its text as it is', async () => {
    const dark = drawSvg(await box('sketch=1;shadow=1;'), { theme: 'dark' });
    expect(dark).toContain('stroke="#000000" stroke-width="0.5" stroke-opacity="0.25"');
    expect(dark).toContain('One</');
  });
  test('is chosen in the panel, and the whole of it can still be grabbed', async () => {
    const editor = await open({ diagram: await box('fillColor=#ffcc99;') });
    await press(thing('a'), 20, 20);
    await check('Hand-drawn');
    expect(shape(editor.now(), 'a').look.sketch).toEqual({ fill: 'hachure' });
    expect(one('[data-thing="a"] path').getAttribute('fill')).toBe('transparent');
    expect(one('[data-thing="a"] path').getAttribute('pointer-events')).toBe('all');
    await pick('Filling', 'dots');
    expect(shape(editor.now(), 'a').look.sketch).toEqual({ fill: 'dots' });
    await check('Hand-drawn');
    expect(shape(editor.now(), 'a').look.sketch).toBeUndefined();
  });
});

describe('what moves along a line', () => {
  test('is read and written as in diagrams.net', async () => {
    const diagram = await pair(
      'flowAnimation=1;flowAnimationType=dot;flowAnimationDirection=reverse;flowAnimationDuration=900;flowAnimationCount=3;flowAnimationSize=20;',
    );
    expect(lineOf(diagram).flow).toEqual({
      as: 'dot',
      reverse: true,
      time: 900,
      count: 3,
      size: 20,
    });
    expect(lineOf(await pair('')).flow).toBeUndefined();
    const file = writeDrawio(
      changed(await pair(''), (page) =>
        withLine(page, ['l'], { flow: { as: 'ring', reverse: false } }),
      ),
    );
    expect(file).toContain('flowAnimation=1;flowAnimationType=ring;');
    expect(lineOf(await readDrawio(file)).flow).toEqual({ as: 'ring', reverse: false });
  });
  test('are dashes that go on by one dash and one gap', async () => {
    const moving = async (style: string): Promise<string> =>
      pathsIn(drawSvg(await pair(`flowAnimation=1;${style}`))).find((path) =>
        path.includes('data-flow'),
      ) ?? '';
    const own = await moving('');
    expect(own).toContain('stroke-dasharray="8"');
    expect(own).toContain('--flow: 16px; --time: 500ms; --wait: 0ms; --way: normal');
    expect(await moving('dashed=1;dashPattern=2 6;strokeWidth=3;')).toContain(
      '--flow: 24px; --time: 750ms',
    );
    // It would only flicker
    expect(await moving('dashed=1;dashPattern=1 1;')).toContain('--flow: 2px; --time: 100ms');
    expect(await moving('flowAnimationDirection=reverse;')).toContain('--way: reverse');
  });
  test('are dots over the line, evenly spread', async () => {
    const svg = drawSvg(
      await pair('strokeColor=#ff0000;flowAnimation=1;flowAnimationType=dot;flowAnimationCount=2;'),
    );
    const moving = pathsIn(svg).filter((path) => path.includes('data-flow'));
    expect(moving).toHaveLength(1);
    expect(moving[0]).toContain('stroke="#ff0000" stroke-width="8" stroke-linecap="round"');
    expect(moving[0]).toContain('pathLength="100" stroke-dasharray="0 50.5"');
    expect(moving[0]).toContain('--time: 750ms; --wait: -375ms');
  });
  test('are rings, with paper inside, which is dark on a dark page', async () => {
    const diagram = await pair('flowAnimation=1;flowAnimationType=ring;');
    const inside = (svg: string): string | undefined =>
      pathsIn(svg).findLast((path) => path.includes('data-flow'));
    expect(inside(drawSvg(diagram))).toContain('stroke="#ffffff" stroke-width="10"');
    expect(inside(drawSvg(diagram, { theme: 'dark' }))).toContain('stroke="#1a1a1a"');
  });
  test('a file brings the rule for it along, and only when it needs one', async () => {
    expect(drawSvg(await pair(''))).not.toContain('<style>');
    const svg = drawSvg(await pair('flowAnimation=1;'));
    expect(svg.match(/<style>/gu)).toHaveLength(1);
    expect(svg).toContain('@media (prefers-reduced-motion:no-preference)');
  });
  test('is chosen in the panel, turned around, and stopped for all of the drawing', async () => {
    const editor = await open({ diagram: await pair('') });
    expect(all('button[aria-label="Stop the flow"]')).toHaveLength(0);
    await press(thing('l'), 200, 30);
    await pick('Flow', 'dot');
    expect(lineOf(editor.now()).flow).toEqual({ as: 'dot', reverse: false });
    await check('Flows backward');
    expect(lineOf(editor.now()).flow?.reverse).toBe(true);
    await flush();
    expect(canvas().dataset['flow']).toBe('on');
    const before = editor.edits();
    await click('Stop the flow');
    expect(canvas().dataset['flow']).toBe('still');
    await click('Let it flow');
    expect(canvas().dataset['flow']).toBe('on');
    // It is no part of the drawing
    expect(editor.edits()).toBe(before);
    await pick('Flow', 'none');
    expect(lineOf(editor.now()).flow).toBeUndefined();
  });
});
