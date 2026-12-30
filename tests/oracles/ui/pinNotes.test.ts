/**
 * A pin note finds its element again. Its selector is made on one render and used on another, so it
 * has to name the same place in the same markup, whatever ids, test ids and shadow roots are there.
 *
 *   <ul><li></li><li>this one</li></ul>   → the second item, not the first
 *   two elements with the same id         → the one that was pointed at
 *
 * The expected element is the one at the same position in a second copy of the tree.
 */
import { expect } from 'bun:test';

import { constant, constantFrom, nat, option, record, array, type Arbitrary } from 'fast-check';

import { find, selectorOf } from '../../../src/ui/addons/pinNotes/selector';
import { setupDom } from '../../support/dom';
import { oracle } from '../oracle';

setupDom('<div id="storybook-root"></div>');

type Markup = {
  tag: string;
  id: string | null;
  testId: string | null;
  shadow: boolean;
  children: Markup[];
};

/** Trees of up to so many levels. */
const tree = (levels: number): Arbitrary<Markup> =>
  record({
    tag: constantFrom('div', 'p', 'span', 'x-card'),
    id: option(constantFrom('save', 'main-nav', ':r1:', '7', 'a"b')),
    testId: option(constantFrom('card', 'a b', 'q"\\', '', 'a > b', 'a >>> b')),
    shadow: constantFrom(false, false, true),
    children: levels <= 1 ? constant([]) : array(tree(levels - 1), { maxLength: 3 }),
  });

/** Draws the tree, and lists its elements in the order in which they are drawn. */
function draw(trees: readonly Markup[], into: ParentNode): Element[] {
  return trees.flatMap(({ tag, id, testId, shadow, children }) => {
    const el = document.createElement(tag);
    if (id !== null) el.id = id;
    if (testId !== null) el.dataset['testid'] = testId;
    into.append(el);
    // Browsers allow a shadow root on div, p, span and custom elements
    return [el, ...draw(children, shadow ? el.attachShadow({ mode: 'open' }) : el)];
  });
}

const leaf = (more: Partial<Markup>): Markup => ({
  tag: 'p',
  id: null,
  testId: null,
  shadow: false,
  children: [],
  ...more,
});

const inputs: Arbitrary<{ trees: Markup[]; pick: number }> = record({
  trees: array(tree(4), { minLength: 1, maxLength: 4 }),
  pick: nat(),
});

oracle({
  law: 'For every element of a story, its note finds the same element after the story rendered anew',
  authority: 'docs/addons/bundled/pin-notes.md',
  inputs,
  edges: [
    { trees: [leaf({}), leaf({})], pick: 1 },
    { trees: [leaf({ id: 'save' }), leaf({ id: 'save' })], pick: 1 },
    { trees: [leaf({ tag: 'div' }), leaf({ testId: 'q"\\' })], pick: 1 },
    { trees: [leaf({ tag: 'x-card', shadow: true, children: [leaf({}), leaf({})] })], pick: 2 },
    // The same steps further inside, earlier in the document
    {
      trees: [
        leaf({
          shadow: true,
          children: [
            leaf({ tag: 'div', children: [leaf({ tag: 'span', children: [leaf({ tag: 'b' })] })] }),
            leaf({ tag: 'span', children: [leaf({ tag: 'b' })] }),
          ],
        }),
      ],
      pick: 5,
    },
    // The same id outside and inside a shadow root
    {
      trees: [leaf({ id: 'save' }), leaf({ shadow: true, children: [leaf({ id: 'save' })] })],
      pick: 2,
    },
  ],
  check: async ({ trees, pick }) => {
    const root = document.querySelector('#storybook-root');
    if (root === null) throw new Error('no root');
    root.replaceChildren();
    const before = draw(trees, root);
    const at = pick % before.length;
    const pointedAt = before[at];
    if (pointedAt === undefined) throw new Error('no element');
    const selector = selectorOf(pointedAt);
    root.replaceChildren();
    const after = draw(trees, root);
    expect(after.indexOf(find(selector) ?? root)).toBe(at);
  },
});
