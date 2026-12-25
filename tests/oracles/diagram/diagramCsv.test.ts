/**
 * Diagrams made of a table with commas, over any rows, names and connections.
 *
 *   - Every row is one shape with its text, however the cells are quoted.
 *   - Every name that is a row of the table is one line, from the one to the other.
 *   - No two shapes are on each other.
 *
 * The table is written here from the rows, and the drawing is compared with them.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record, string } from 'fast-check';

import { plain, type Shape } from '../../../packages/diagram/src/model';
import { diagramFromText } from '../../../packages/diagram/src/written/written';
import { oracle } from '../oracle';

const LAYOUTS = ['auto', 'horizontalflow', 'circle', 'organic'] as const;
const inputs = record({
  layout: constantFrom(...LAYOUTS),
  separator: constantFrom(',', '\t', ';'),
  rows: array(
    record({
      text: string({ unit: constantFrom('a', 'B', ' ', ',', '"', ';', '#', '%'), maxLength: 12 }),
      to: array(integer({ min: 0, max: 14 }), { maxLength: 3 }),
    }),
    { minLength: 1, maxLength: 12 },
  ),
});
const quoted = (text: string): string => `"${text.replaceAll('"', '""')}"`;
const isOn = ({ box: a }: Shape, { box: b }: Shape): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

oracle({
  law: 'a table with commas has a shape for every row, and a line for every row that another names',
  authority: 'docs/ui/diagram.md "From a text"',
  inputs,
  edges: [
    { layout: 'auto', separator: ',', rows: [{ text: '#a,"b"', to: [0] }] },
    // Three that name each other, and one that nobody knows
    {
      layout: 'horizontalflow',
      separator: '\t',
      rows: [
        { text: 'a', to: [1, 14] },
        { text: 'a', to: [2, 1] },
        { text: '', to: [0] },
      ],
    },
  ],
  async check({ layout, separator, rows }) {
    const table = rows.map(({ text, to }, i) =>
      [`r${String(i)}`, quoted(text), quoted(to.map((one) => `r${String(one)}`).join(', '))].join(
        separator,
      ),
    );
    const text = [
      '# label: %key%:%text%',
      '# connect: {"from": "to", "to": "key"}',
      `# layout: ${layout}`,
      ['key', 'text', 'to'].join(separator),
      ...table,
    ].join('\n');
    const things = diagramFromText(text).pages[0]?.things ?? [];
    const shapes = things.filter((thing): thing is Shape => thing.kind === 'shape');
    // Spaces are drawn as one, and none at the ends, as in any HTML
    const clean = (one: string): string => one.replaceAll(/\s+/gu, ' ').trim();
    expect(shapes.map((shape) => clean(plain(shape.text)))).toEqual(
      rows.map((row, i) => clean(`r${String(i)}:${row.text.trim()}`)),
    );
    const numbers = new Map(shapes.map(({ id }, i) => [id, i]));
    const joins = things.flatMap((thing) =>
      thing.kind === 'line'
        ? [[numbers.get(thing.from.thing ?? ''), numbers.get(thing.to.thing ?? '')]]
        : [],
    );
    expect(joins).toEqual(
      rows.flatMap(({ to }, i) => to.filter((one) => one < rows.length).map((one) => [i, one])),
    );
    shapes.forEach((a, i) => {
      shapes.slice(i + 1).forEach((b) => {
        expect(isOn(a, b)).toBe(false);
      });
    });
  },
});
