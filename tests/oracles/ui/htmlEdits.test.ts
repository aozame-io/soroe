/**
 * What is typed over the HTML of an element is what stands on the page then, and Undo brings back
 * the nodes that were there: the same objects, so that the framework that made them goes on working.
 *
 *   write(<ul><li>a</li></ul>, '<ul><li>b</li><li>a</li></ul>') → the page has the second
 *   undo()                                                       → the first, node for node
 *
 * The expected answers do not use the code under test: the browser's own parser says what the typed
 * text is, and the nodes are noted down before the change.
 */
import { expect } from 'bun:test';

import { array, constantFrom, letrec, record, type Arbitrary } from 'fast-check';

import { morphNodes } from '../../../src/ui/addons/devtools/elements/morph';
import { setupDom } from '../../support/dom';
import { oracle } from '../oracle';

setupDom('<main></main>');

const { tree } = letrec<{ tree: string; node: string }>((tie) => ({
  node: record({
    tag: constantFrom('p', 'b', 'i'),
    attr: constantFrom('', ' class="a"', ' class="b" title="t"', ' hidden=""'),
    inside: array(tie('node'), { maxLength: 2 }),
    text: constantFrom('', 'x', 'y'),
  }).map(({ tag, attr, inside, text }) => `<${tag}${attr}>${text}${inside.join('')}</${tag}>`),
  tree: array(tie('node'), { maxLength: 4 }).map((nodes) => nodes.join('')),
}));
const inputs: Arbitrary<{ before: string; after: string }> = record({ before: tree, after: tree });

const allNodes = (root: Node): Node[] => {
  const inside = [...root.childNodes];
  return [...inside, ...inside.flatMap((node) => allNodes(node))];
};
const parse = (html: string): HTMLTemplateElement => {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template;
};

oracle({
  law: 'For every two HTML texts, the second takes the place of the first, and Undo brings back the same nodes',
  authority: 'docs/addons/bundled/devtools.md, "Change styles and HTML"',
  inputs,
  edges: [
    { before: '', after: '<p>x</p>' },
    { before: '<p>x</p>', after: '' },
    { before: '<p>x</p><p>x</p>', after: '<p>x</p>' },
    { before: '<i class="b" title="t"></i>', after: '<i title="t" class="b"></i>' },
    { before: '<b @click="a"></b>', after: '<b @click="b" x="y"></b>' },
    { before: '<b>x</b>', after: '<i>x</i>' },
    { before: '<p><b>x</b><i>y</i></p>', after: '<p><i>y</i><b>x</b></p>' },
  ],
  check: async ({ before, after }) => {
    const main = document.createElement('main');
    const end = document.createElement('footer');
    main.innerHTML = before;
    main.append(end);
    const nodes = allNodes(main);
    const wanted = document.createElement('main');
    wanted.innerHTML = `${after}<footer></footer>`;
    const undo = morphNodes(
      main,
      [...main.childNodes].filter((node) => node !== end),
      [...parse(after).content.childNodes],
      end,
    );
    // The browser's own comparison: the order of attributes says nothing in HTML
    expect(main.isEqualNode(wanted)).toBe(true);
    undo.toReversed().forEach((step) => {
      step();
    });
    expect(main.innerHTML).toBe(`${parse(before).innerHTML}<footer></footer>`);
    const back = allNodes(main);
    expect(back).toHaveLength(nodes.length);
    expect(back.every((node, i) => node === nodes[i])).toBe(true);
  },
});
