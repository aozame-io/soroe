/**
 * Diagrams made of a text, over any flowchart and any tables.
 *
 *   - Every shape and every line of the text is there once, joined as the text says.
 *   - No two shapes that lie in the same thing are on each other, and what lies in a group is within it.
 *   - Outside of groups, a line that is on no circle leads down.
 *
 * The text is written here from the shapes and lines, and the drawing is compared with them.
 */
import { expect } from 'bun:test';

import { array, integer, record } from 'fast-check';

import { plain, type Shape, type Thing } from '../../../packages/diagram/src/model';
import { diagramFromText } from '../../../packages/diagram/src/written/written';
import { oracle } from '../oracle';

type Chart = {
  /** For each shape its form, by the number of its brackets, and the group it lies in; 0 is none. */
  shapes: { form: number; group: number; words: number }[];
  lines: { from: number; to: number; words: number }[];
};
const FORMS = ['[ ]', '( )', '{ }', '(( ))', '[( )]', '{{ }}', '[/ /]', '([ ])'] as const;
const GROUPS = 3;

const inputs = record({
  shapes: array(
    record({
      form: integer({ min: 0, max: FORMS.length - 1 }),
      group: integer({ min: 0, max: GROUPS }),
      words: integer({ min: 0, max: 12 }),
    }),
    { minLength: 1, maxLength: 16 },
  ),
  lines: array(
    record({
      from: integer({ min: 0, max: 15 }),
      to: integer({ min: 0, max: 15 }),
      words: integer({ min: 0, max: 4 }),
    }),
    { maxLength: 24 },
  ),
});

const nameOf = (i: number, words: number): string =>
  [`n${String(i)}`, ...Array.from({ length: words }, () => 'word')].join(' ');
function textOf({ shapes, lines }: Chart): string {
  const node = (i: number): string => {
    const [open = '', close = ''] = (FORMS[shapes[i]?.form ?? 0] ?? '[ ]').split(' ');
    return `n${String(i)}${open}"${nameOf(i, shapes[i]?.words ?? 0)}"${close}`;
  };
  const inGroup = (group: number): string[] =>
    shapes.flatMap((shape, i) => (shape.group === group ? [node(i)] : []));
  // The third group lies in the second
  return [
    'flowchart TD',
    ...inGroup(0),
    'subgraph g1',
    ...inGroup(1),
    'end',
    'subgraph g2',
    ...inGroup(2),
    'subgraph g3',
    ...inGroup(3),
    'end',
    'end',
    ...lines.map(
      ({ from, to, words }) =>
        `n${String(from)} -->${words === 0 ? '' : `|${nameOf(from, words)}|`} n${String(to)}`,
    ),
  ].join('\n');
}
const isOn = ({ box: a }: Shape, { box: b }: Shape): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

function isBack(lines: Chart['lines'], from: number, to: number): boolean {
  const seen = new Set([to]);
  seen.forEach((at) => {
    lines.forEach((line) => {
      if (line.from === at) seen.add(line.to);
    });
  });
  return seen.has(from);
}

oracle<Chart>({
  law: 'a text gives each of its shapes and lines once, in places of their own',
  authority: 'docs/ui/diagram.md "From a text"',
  inputs,
  edges: [
    { shapes: [{ form: 0, group: 0, words: 0 }], lines: [{ from: 0, to: 0, words: 1 }] },
    {
      shapes: [1, 2, 3, 0].map((group) => ({ form: 2, group, words: 6 })),
      lines: [
        { from: 0, to: 1, words: 0 },
        { from: 1, to: 2, words: 2 },
        { from: 2, to: 0, words: 0 },
        { from: 2, to: 3, words: 0 },
      ],
    },
  ],
  async check(chart) {
    const known = {
      ...chart,
      lines: chart.lines.filter(
        ({ from, to }) => from < chart.shapes.length && to < chart.shapes.length,
      ),
    };
    const things: readonly Thing[] = diagramFromText(textOf(known)).pages[0]?.things ?? [];
    const all = things.filter((thing): thing is Shape => thing.kind === 'shape');
    const byName = new Map(all.map((shape) => [plain(shape.text).split(' ')[0], shape]));
    expect(new Set(byName.keys())).toEqual(
      new Set([...known.shapes.keys().map((i) => `n${String(i)}`), 'g1', 'g2', 'g3']),
    );
    expect(all).toHaveLength(byName.size);
    const idOf = (name: string): string | undefined => byName.get(name)?.id;
    const homes = [things[0]?.id, idOf('g1'), idOf('g2'), idOf('g3')];
    known.shapes.forEach(({ group, words }, i) => {
      const shape = byName.get(`n${String(i)}`);
      expect(shape?.parent).toBe(homes[group]);
      expect(plain(shape?.text ?? [])).toBe(nameOf(i, words));
    });
    const joins = things.flatMap((thing) =>
      thing.kind === 'line' ? [[thing.from.thing, thing.to.thing, plain(thing.text)]] : [],
    );
    expect(joins).toEqual(
      known.lines.map(({ from, to, words }) => [
        idOf(`n${String(from)}`),
        idOf(`n${String(to)}`),
        words === 0 ? '' : nameOf(from, words),
      ]),
    );

    all.forEach((a, i) => {
      all.slice(i + 1).forEach((b) => {
        if (a.parent === b.parent) expect(isOn(a, b)).toBe(false);
      });
      const home = all.find(({ id }) => id === a.parent);
      if (home === undefined) return;
      // Below the title, and not beyond the edges
      expect(a.box.x).toBeGreaterThanOrEqual(0);
      expect(a.box.y).toBeGreaterThanOrEqual(home.params['startSize'] ?? Infinity);
      expect(a.box.x + a.box.width).toBeLessThanOrEqual(home.box.width);
      expect(a.box.y + a.box.height).toBeLessThanOrEqual(home.box.height);
    });
    if (known.shapes.some(({ group }) => group !== 0)) return;
    known.lines.forEach(({ from, to }) => {
      const [a, b] = [byName.get(`n${String(from)}`), byName.get(`n${String(to)}`)];
      if (a === undefined || b === undefined || isBack(known.lines, from, to)) return;
      expect(b.box.y).toBeGreaterThanOrEqual(a.box.y + a.box.height);
    });
  },
});
