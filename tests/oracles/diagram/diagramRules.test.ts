/**
 * The rules that change the look of things by their data in the diagram editor.
 *
 *   rules `state = late → red`, `state = late → blue, dashed` → red and dashed: the first one that sets a value wins
 *   a color scale from 0 to 100 → between two of its colors each part of the color lies between those of the two
 *   whatever the rules are → the drawing itself is what it was, and has the same rules after `.drawio`
 *
 * The expected look is put together here from the rules that are for the thing, by a comparison of whole texts alone.
 */
import { expect } from 'bun:test';

import {
  array,
  constant,
  constantFrom,
  dictionary,
  double,
  integer,
  option,
  record,
  tuple,
  type Arbitrary,
} from 'fast-check';

import { drawSvg } from '../../../packages/diagram/src/draw/svg';
import { readDrawio } from '../../../packages/diagram/src/file/read';
import { writeDrawio } from '../../../packages/diagram/src/file/write';
import type { Diagram, Thing } from '../../../packages/diagram/src/model';
import { RULE_SIGNS, type MatchRule, type Rule } from '../../../packages/diagram/src/rule';
import { colorAlong, styleBy } from '../../../packages/diagram/src/shapes/ruling';
import { BOX, cells, fileOf } from '../../../packages/diagram/tests/samples';
import { oracle } from '../oracle';

const VALUES = ['late', 'done', '図'] as const;
const color = constantFrom('#ff0000', '#00ff00', '#0000ff');
const style = record(
  { fillColor: color, strokeColor: color, fontColor: color, strokeWidth: constantFrom('1', '3') },
  { requiredKeys: [] },
);
const plain: Arbitrary<MatchRule> = record({
  property: constantFrom('state', 'owner'),
  op: constantFrom('=', '!='),
  value: constantFrom(...VALUES),
  style,
});

const FILE = (state: string, owner: string): string =>
  fileOf(
    cells(
      `<object id="a" label="A" state="${state}" owner="${owner}"><mxCell style="html=1;" vertex="1" parent="1"><mxGeometry ${BOX} as="geometry"/></mxCell></object>`,
    ),
  );
const thingIn = (diagram: Diagram): Thing => {
  const found = diagram.pages[0]?.things.find(({ id }) => id === 'a');
  if (found === undefined) throw new Error('no thing');
  return found;
};

oracle({
  law: 'of the rules that are for a thing, the first one that sets a value wins',
  authority: 'docs/ui/diagram.md "Style rules"; the window "Style rules" of diagrams.net 33',
  inputs: record({
    rules: array(plain, { maxLength: 6 }),
    state: constantFrom(...VALUES),
    owner: constantFrom(...VALUES),
  }),
  edges: [{ rules: [], state: 'late', owner: 'done' }],
  async check({ rules, state, owner }) {
    const has: Readonly<Record<string, string>> = { state, owner };
    const expected: Record<string, string> = {};
    rules.toReversed().forEach((rule) => {
      if ((has[rule.property] === rule.value) === (rule.op === '='))
        Object.assign(expected, rule.style);
    });
    const thing = thingIn(await readDrawio(FILE(state, owner)));
    expect(Object.fromEntries(styleBy(rules, thing))).toEqual(expected);
  },
});

const partsOf = (hex: string): number[] =>
  [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
const anyColor = tuple(
  integer({ min: 0, max: 255 }),
  integer({ min: 0, max: 255 }),
  integer({ min: 0, max: 255 }),
).map((parts) => `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`);
oracle({
  law: 'a color scale has its colors at equal distances, and only colors between two neighbors elsewhere',
  authority: 'docs/ui/diagram.md "Style rules"',
  inputs: record({
    colors: array(anyColor, { minLength: 2, maxLength: 5 }),
    place: double({ min: -1, max: 2, noNaN: true }),
  }),
  edges: [
    { colors: ['#000000', '#ffffff'], place: 1 },
    { colors: ['#000000', '#ffffff'], place: 0 },
  ],
  check({ colors, place }) {
    const last = colors.length - 1;
    colors.forEach((one, i) => {
      expect(colorAlong(colors, i / last)).toBe(one);
    });
    const found = partsOf(colorAlong(colors, place) ?? '');
    const isBetween = colors.slice(1).some((to, i) => {
      const [low, high] = [partsOf(colors[i] ?? ''), partsOf(to)];
      return found.every((part, at) => {
        const ends = [low[at] ?? 0, high[at] ?? 0];
        return part >= Math.min(...ends) && part <= Math.max(...ends);
      });
    });
    expect(isBetween).toBe(true);
    return Promise.resolve();
  },
});

const words = constantFrom('', 'late', '<5>', '"', '図', '10', '__proto__');
const common = { property: words, tags: option(constantFrom('x', 'x y'), { nil: undefined }) };
const any: Arbitrary<Rule> = constantFrom('match', 'scale').chain((kind): Arbitrary<Rule> =>
  kind === 'match'
    ? record({
        ...common,
        op: constantFrom(...RULE_SIGNS),
        value: words,
        style: dictionary(constantFrom('fillColor', 'odd', '__proto__'), words),
      })
    : record({
        ...common,
        op: constant('scale'),
        min: integer(),
        max: integer(),
        colors: array(words, { maxLength: 3 }),
        target: words,
      }),
);
oracle({
  law: 'rules are the same after .drawio, and change nothing but how the drawing looks',
  authority: 'docs/ui/diagram.md "Style rules"',
  inputs: array(any, { minLength: 1, maxLength: 4 }),
  edges: [],
  async check(rules) {
    const file = FILE('late', '10');
    const drawing = await readDrawio(file);
    const ruled = { ...drawing, pages: drawing.pages.map((page) => ({ ...page, rules })) };
    expect(drawSvg(ruled)).toStartWith('<svg');
    const again = await readDrawio(writeDrawio(ruled));
    expect(again.pages[0]?.rules).toEqual(rules);
    const [page] = again.pages;
    if (page === undefined) throw new Error('no page');
    const without = { ...again, pages: [{ ...page, rules: undefined }] };
    expect(thingIn(without)).toEqual(thingIn(drawing));
    expect(drawSvg(without)).toBe(drawSvg(drawing));
  },
});
