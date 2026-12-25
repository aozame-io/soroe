/**
 * The diagram editor's own file (`.soroe`) holds everything a drawing is made of. What is written and read again is the
 * drawing that went in, whatever is in it.
 *
 *   a shape without a fill, a line with three corners, a text in two colors, the same picture twice → the same
 *   a file from `.drawio`, saved in our form and written as `.drawio` again → the cells it had
 *
 * The drawing that goes in is the expected one.
 */
import { expect } from 'bun:test';

import {
  array,
  boolean,
  constant,
  constantFrom,
  dictionary,
  double,
  integer,
  option,
  record,
  string,
  tuple,
  uniqueArray,
  type Arbitrary,
} from 'fast-check';

import { readDiagram, writeDiagram } from '../../../packages/diagram/src/file/open';
import {
  SKETCH_FILLS,
  type Arrow,
  type Diagram,
  type End,
  type Flow,
  type Layer,
  type Line,
  type Look,
  type Page,
  type RichText,
  type Shape,
  type Sketch,
  type TextLook,
  type Thing,
} from '../../../packages/diagram/src/model';
import { RULE_SIGNS, type Rule } from '../../../packages/diagram/src/rule';
import { oracle } from '../oracle';

const withId = (thing: Thing, i: number): Thing => ({ ...thing, id: `t${String(i)}` });

const maybe = <T>(of: Arbitrary<T>): Arbitrary<T | undefined> => option(of, { nil: undefined });
/** No `-0`: JSON has only one zero. */
const num = double({ min: -1e6, max: 1e6, noNaN: true }).map((value) => value + 0);
const positive = double({ min: 0, max: 1e5, noNaN: true });
const words = string({
  unit: constantFrom('a', ' ', '"', '\\', '\n', '図', '<', '😀'),
  maxLength: 6,
});
const name = constantFrom('a', 'size', 'constructor', '__proto__', 'x y');
const color = constantFrom('#ff0000', '#000000', '#ffffff', 'red', 'rgb(1, 2, 3)');
const point = record({ x: num, y: num });

const sketch: Arbitrary<Sketch> = record({
  fill: constantFrom(...SKETCH_FILLS),
  gap: maybe(positive),
  angle: maybe(num),
  weight: maybe(positive),
  jiggle: maybe(positive),
});
const look: Arbitrary<Look> = record({
  fill: maybe(color),
  gradient: maybe(color),
  gradientTo: constantFrom('north', 'east', 'south', 'west'),
  body: maybe(color),
  stroke: maybe(color),
  strokeWidth: positive,
  dash: array(positive, { maxLength: 3 }),
  opacity: double({ min: 0, max: 1, noNaN: true }),
  rounded: boolean(),
  shadow: boolean(),
  sketch: maybe(sketch),
});
const textLook: Arbitrary<TextLook> = record({
  size: positive,
  family: constantFrom('Helvetica', 'Noto Sans'),
  color,
  bold: boolean(),
  italic: boolean(),
  underline: boolean(),
  strike: boolean(),
  align: constantFrom('left', 'center', 'right'),
  valign: constantFrom('top', 'middle', 'bottom'),
  wraps: boolean(),
  sideways: boolean(),
  back: maybe(color),
  beside: record({ x: constantFrom(-1, 0, 1), y: constantFrom(-1, 0, 1) }),
  inset: record({ top: num, right: num, bottom: num, left: num }),
});
const text: Arbitrary<RichText> = array(
  record({
    text: words,
    bold: maybe(boolean()),
    italic: maybe(boolean()),
    underline: maybe(boolean()),
    strike: maybe(boolean()),
    color: maybe(color),
    size: maybe(positive),
  }),
  { maxLength: 3 },
);
const common = {
  text,
  hidden: boolean(),
  locked: boolean(),
  kept: constant(undefined),
  link: maybe(words),
  tooltip: maybe(words),
  data: maybe(
    uniqueArray(record({ name: constantFrom('a', 'owner', '担当', '__proto__'), value: words }), {
      minLength: 1,
      maxLength: 3,
      selector: (one) => one.name,
    }),
  ),
  placeholders: maybe(constant(true)),
  unruled: maybe(constant(true)),
};
const rule: Arbitrary<Rule> = record({
  property: words,
  tags: maybe(words),
  op: constantFrom(...RULE_SIGNS),
  value: words,
  style: dictionary(name, words, { maxKeys: 2 }),
});
const picture = constantFrom('data:image/png;base64,AAAA', 'data:image/svg+xml,%3Csvg/%3E');
const layer: Arbitrary<Layer> = record({
  ...common,
  kind: constant('layer'),
  id: constant(''),
  parent: constant(undefined),
});
const shape: Arbitrary<Shape> = record({
  ...common,
  kind: constant('shape'),
  id: constant(''),
  parent: maybe(constantFrom('t0', 't1')),
  shape: constantFrom('rectangle', 'image', 'odd "form"'),
  box: record({ x: num, y: num, width: positive, height: positive }),
  rotation: num,
  flipX: boolean(),
  flipY: boolean(),
  params: dictionary(name, num, { maxKeys: 3 }),
  image: maybe(picture),
  container: boolean(),
  collapsed: boolean(),
  foldable: boolean(),
  otherSize: maybe(record({ width: positive, height: positive })),
  placed: maybe(point),
  look,
  textLook,
});
const end: Arbitrary<End> = record({
  thing: maybe(constantFrom('t0', 't1')),
  at: maybe(point),
  point: maybe(point),
});
const arrow: Arbitrary<Arrow> = record({
  head: constantFrom('none', 'block', 'odd'),
  size: positive,
  filled: boolean(),
});
const flow: Arbitrary<Flow> = record({
  as: constantFrom('dash', 'dot', 'ring'),
  reverse: boolean(),
  time: maybe(positive),
  count: maybe(positive),
  size: maybe(positive),
});
const line: Arbitrary<Line> = record({
  ...common,
  kind: constant('line'),
  id: constant(''),
  parent: maybe(constantFrom('t0', 't1')),
  from: end,
  to: end,
  via: array(point, { maxLength: 3 }),
  route: constantFrom('straight', 'orthogonal'),
  curved: boolean(),
  start: arrow,
  end: arrow,
  flow: maybe(flow),
  textAt: point,
  textBy: point,
  look,
  textLook,
});
const thing: Arbitrary<Thing> = constantFrom('layer', 'shape', 'line').chain(
  (kind): Arbitrary<Thing> => (kind === 'layer' ? layer : kind === 'shape' ? shape : line),
);
const page: Arbitrary<Page> = record({
  id: words,
  name: words,
  things: tuple(layer, array(thing, { maxLength: 5 })).map(([first, more]) =>
    [first, ...more].map(withId),
  ),
  grid: boolean(),
  gridSize: integer({ min: 1, max: 100 }),
  background: maybe(color),
  math: maybe(constant(true)),
  rules: maybe(array(rule, { maxLength: 3 })),
  kept: constant(undefined),
});

oracle<Diagram>({
  law: 'a drawing that is written in our own form and read again is the same',
  authority: 'docs/ui/diagram.md "Two forms of files"',
  inputs: record({
    pages: array(page, { minLength: 1, maxLength: 3 }),
    kept: constant(undefined),
    format: constant('json'),
  }),
  edges: [],
  async check(diagram) {
    const file = writeDiagram(diagram);
    expect(await readDiagram(file)).toEqual(diagram);
    // A line for each thing, so that a change of one shows as one line
    const things = diagram.pages.flatMap((one) => one.things);
    for (const [i, one] of file
      .split('\n')
      .filter((row) => row.includes('"kind":'))
      .entries())
      expect(one).toContain(`"id":${JSON.stringify(things[i]?.id)}`);
  },
});

type Cells = { style: string; value: string; odd: string }[];
oracle<Cells>({
  law: 'a .drawio file that takes the way through our own form still has its cells',
  authority: 'docs/ui/diagram.md "Two forms of files"',
  inputs: array(
    record({
      style: constantFrom('', 'rounded=1;foo=bar;', 'shape=mxgraph.odd;fillColor=none;html=1;'),
      value: constantFrom('', 'One', '図 2'),
      odd: constantFrom('', '1', 'x'),
    }),
    { maxLength: 4 },
  ),
  edges: [],
  async check(cells) {
    const written = cells.map(
      ({ style, value, odd }, i) =>
        `<mxCell id="c${String(i)}" value="${value}" style="${style}" vertex="1" parent="1" xodd="${odd}"><mxGeometry x="1" y="2" width="30" height="40" as="geometry"/></mxCell>`,
    );
    const file = `<mxfile host="somewhere" xodd="1"><diagram id="p" name="One" xodd="2"><mxGraphModel dx="10" math="1" grid="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${written.join('')}</root></mxGraphModel></diagram></mxfile>`;
    const through = await readDiagram(writeDiagram(await readDiagram(file), 'json'));
    const back = writeDiagram(through, 'drawio').replaceAll('\n', '');
    expect(back).toBe(file.replaceAll('\n', ''));
  },
});
