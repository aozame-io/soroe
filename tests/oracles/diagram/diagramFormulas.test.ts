/**
 * Formulas are found in a text by the signs around them, as in draw.io.
 *
 *   'E is \(mc^2\).' → 'E is ', the formula mc^2 in the line, '.'
 *   'costs 5$ or \(' → the text as it is
 *
 * The expected parts are those that the text was put together from.
 */
import { expect } from 'bun:test';

import { array, constantFrom, record, string, type Arbitrary } from 'fast-check';

import { splitAtFormulas, type FormulaKind } from '../../../packages/diagram/src/draw/formulas';
import { oracle } from '../oracle';

type Part = { signs: 'none' | 'round' | 'dollars' | 'square' | 'ticks'; inside: string };
const SIGNS = {
  none: ['', ''],
  round: [String.raw`\(`, String.raw`\)`],
  dollars: ['$$', '$$'],
  square: [String.raw`\[`, String.raw`\]`],
  ticks: ['`', '`'],
} as const;
const KINDS = { round: 'line', dollars: 'block', square: 'block', ticks: 'ascii' } as const;

/** No signs in it, and nothing that becomes one beside another part. */
const inside = string({
  unit: constantFrom('a', ' ', '\n', '(', ')', '[', '{', '^2', String.raw`\pi `, '図', '😀'),
  maxLength: 5,
});
const signs = constantFrom('none', 'round', 'dollars', 'square', 'ticks');
const parts: Arbitrary<Part[]> = array(record({ signs, inside }), { maxLength: 8 });
const written = ({ signs: around, inside: text }: Part): string => {
  const [open, close] = SIGNS[around];
  return `${open}${text}${close}`;
};

oracle<Part[]>({
  law: 'a text is split into what is between its formulas, and the formulas without their signs',
  authority: 'docs/ui/diagram.md, "Formulas"; the delimiters of MathJax in draw.io 33',
  inputs: parts,
  edges: [
    [],
    [{ signs: 'dollars', inside: '' }],
    [
      { signs: 'ticks', inside: 'a' },
      { signs: 'round', inside: 'a' },
    ],
  ],
  check(all) {
    const expected: (string | { source: string; kind: FormulaKind })[] = [];
    let between = '';
    for (const part of all) {
      if (part.signs === 'none') {
        between += part.inside;
        continue;
      }
      if (between !== '') expected.push(between);
      between = '';
      expected.push({ source: part.inside, kind: KINDS[part.signs] });
    }
    if (between !== '') expected.push(between);
    const found = splitAtFormulas(all.map(written).join(''));
    expect(
      found.map((one) => (typeof one === 'string' ? one : { source: one.source, kind: one.kind })),
    ).toEqual(expected);
    return Promise.resolve();
  },
});

oracle({
  law: 'the parts of any text, put together, are the text',
  authority: 'docs/ui/diagram.md, "Formulas": what cannot be read stays as it is written',
  inputs: string({
    unit: constantFrom('$', '`', String.raw`\(`, String.raw`\)`, String.raw`\[`, '\\', ']', 'a'),
    maxLength: 12,
  }),
  edges: ['$$', '$$$', '$$$$$', '``', String.raw`\(\(\)`, 'costs 5$ or 6$'],
  check(text) {
    const found = splitAtFormulas(text);
    expect(found.map((one) => (typeof one === 'string' ? one : one.written)).join('')).toBe(text);
    return Promise.resolve();
  },
});
