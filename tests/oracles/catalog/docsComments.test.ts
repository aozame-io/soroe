/**
 * The changed lines of a docs page go into the catalog without the page's comments.
 *
 *   Text {/* note *\/} more     → `Text more`
 *   `{/* shown *\/}`            → stays, because the page shows it
 *
 * The page is put together from parts, so the expected answer is known before: the parts that are not
 * comments, in their order and on their lines.
 */
import { expect } from 'bun:test';

import { array, constantFrom, record, type Arbitrary } from 'fast-check';

import { withoutComments } from '../../../src/server/review/withoutComments';
import { oracle } from '../oracle';

type Part = { text: string; left: string };

const same = (text: string): Part => ({ text, left: text });
const PARTS: Part[] = [
  same('Plain words.'),
  same('src/**/*.ts と https://example.com/*'),
  same('{value} <Canvas of={Story} />'),
  same('`{/* shown */}` and ``<!-- shown ` -->``'),
  same('```tsx\n<A>{/* shown */}</A>\n<!-- shown\n```'),
  same('> ~~~\n> {/* shown */}\n> ~~~'),
  same('- ```\n  {/* shown */}\n  ```'),
  same('One stray ` tick'),
  { text: '{/* secret */}', left: '' },
  { text: '{ /* secret `code` } */ }', left: '' },
  { text: '{/* secret\n```\nsecret\n*/}', left: '\n\n\n' },
  { text: 'Text {/* secret */} more <!-- secret --> end', left: 'Text more end' },
  { text: '{/* secret */ value}', left: '{ value}' },
  { text: '<!-- secret\n{/* secret -->', left: '\n' },
  { text: '```inline``` {/* secret */}', left: '```inline```' },
];
const parts: Arbitrary<Part[]> = array(record({ part: constantFrom(...PARTS) }), {
  maxLength: 8,
}).map((all) => all.map(({ part }) => part));

oracle<Part[]>({
  law: 'for every page, its comments are gone and everything else stays on its line',
  authority: 'docs/sharing/compare.md: "Comments are left out"',
  inputs: parts,
  edges: [[], ...PARTS.map((part) => [part]), PARTS, PARTS.toReversed()],
  check: async (page) => {
    const join = (key: keyof Part): string => page.map((part) => part[key]).join('\n\n');
    expect(withoutComments(join('text'))).toBe(join('left'));
  },
});
