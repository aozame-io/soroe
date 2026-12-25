/** How the guide editor names what was pressed on the page. */
import { expect } from 'bun:test';

import { array, constantFrom, letrec, option, record, string, type Arbitrary } from 'fast-check';

import { setupDom } from '../../dom';
import { oracle } from '../oracle';

setupDom();
const { selectorFor } = await import('../../../packages/ui/jsx/lib/guideSelector');

type Tree = { tag: string; id: string | null; testid: string | null; children: Tree[] };

/** Few of them, so that the same ones come up twice; and some that a selector has to escape. */
const names: Arbitrary<string> = constantFrom(
  'send',
  'a b',
  '1st',
  '"',
  "it's",
  ']',
  '\\',
  '#x',
  ':r1:',
  'P0-1',
  'ä',
  'x.y',
  '-',
  '--',
);
const { tree } = letrec<{ tree: Tree }>((tie) => ({
  tree: record({
    tag: constantFrom('div', 'span', 'button', 'section'),
    id: option(names),
    testid: option(string({ minLength: 1, maxLength: 4 })),
    children: array(tie('tree'), { maxLength: 3 }),
  }),
}));

function grow({ tag, id, testid, children }: Tree): Element {
  const el = document.createElement(tag);
  if (id !== null) el.id = id;
  if (testid !== null) el.dataset['testid'] = testid;
  el.append(...children.map((child) => grow(child)));
  return el;
}
const leaf = (id: string | null, testid: string | null = null): Tree => ({
  tag: 'div',
  id,
  testid,
  children: [],
});

oracle({
  law: 'For every element of every page, its selector finds that element and nothing else',
  authority: 'docs/ui/components/guides.md, “Make guides on the screen”: what is pressed is chosen',
  inputs: array(tree, { minLength: 1, maxLength: 4 }),
  edges: [
    [leaf(null), leaf(null)],
    [leaf('send'), leaf('send')],
    [{ ...leaf('send'), children: [leaf(null), leaf(null)] }],
    [leaf('"'), leaf(']'), leaf('1st')],
    [leaf(null, 'same'), leaf(null, 'same')],
  ],
  check: (trees) => {
    document.body.replaceChildren(...trees.map((one) => grow(one)));
    document.body.querySelectorAll('*').forEach((el) => {
      const found = [...document.querySelectorAll(selectorFor(el))];
      expect(found.length).toBe(1);
      expect(found[0] === el).toBe(true);
    });
    return Promise.resolve();
  },
});
