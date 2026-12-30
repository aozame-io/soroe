/**
 * What is typed into a line of the HTML, letter by letter, leaves the element as if the last one had
 * been written at once, and Clear brings back the element that was there.
 *
 *   <p title="a">x</p>, then title = "b", then the text "y", then title gone → <p>y</p>
 *   Clear                                                                    → <p title="a">x</p>
 *
 * The expected answers do not use the code under test: the browser's own `setAttribute()`,
 * `removeAttribute()` and `textContent` write the same on a copy.
 */
import { expect } from 'bun:test';

import { array, constantFrom, oneof, record, type Arbitrary } from 'fast-check';

import { createEdits } from '../../../src/ui/addons/devtools/elements/edits';
import { createLineEdits } from '../../../src/ui/addons/devtools/elements/lineEdits';
import { setupDom } from '../../support/dom';
import { oracle } from '../oracle';

setupDom('<main></main>');

type Step = { text: string } | { name: string; value: string | undefined };
type Input = { html: string; steps: Step[] };

const words = constantFrom('x', 'y z', '日本', '"', '<b>', '&amp;');
const steps: Arbitrary<Step[]> = array(
  oneof(
    record({ text: words }),
    record({
      name: constantFrom('title', 'class', 'data-a'),
      value: constantFrom('', 'a', 'b c', '"', '<', undefined),
    }),
  ),
  { maxLength: 8 },
);
const inputs: Arbitrary<Input> = record({
  html: constantFrom('<p>x</p>', '<p title="a">x</p>', '<p class="b" title="a" hidden="">y z</p>'),
  steps,
});

const elementOf = (html: string): { main: Element; el: Element; text: ChildNode } => {
  const main = document.createElement('main');
  main.innerHTML = html;
  const el = main.firstElementChild;
  const text = el?.firstChild;
  if (el === null || text === null || text === undefined) throw new Error('no text');
  document.body.replaceChildren(main);
  return { main, el, text };
};

oracle<Input>({
  law: 'For every way to type into the lines of an element, the last of each part counts, and Clear brings back the first',
  authority: 'docs/addons/bundled/devtools.md, "Change styles and HTML"',
  inputs,
  edges: [
    { html: '<p>x</p>', steps: [] },
    { html: '<p>x</p>', steps: [{ text: 'y z' }, { text: 'x' }] },
    { html: '<p title="a">x</p>', steps: [{ name: 'title', value: undefined }] },
    {
      html: '<p title="a">x</p>',
      steps: [
        { name: 'title', value: undefined },
        { name: 'title', value: 'a' },
      ],
    },
  ],
  check: async ({ html, steps: typed }) => {
    const wanted = elementOf(html);
    typed.forEach((step) => {
      if ('text' in step) wanted.text.nodeValue = step.text;
      else if (step.value === undefined) wanted.el.removeAttribute(step.name);
      else wanted.el.setAttribute(step.name, step.value);
    });
    const { main, el, text } = elementOf(html);
    const edits = createEdits(() => 'A story');
    const lines = createLineEdits(edits);
    typed.forEach((step) => {
      if ('text' in step) lines.setText(el, el, step.text);
      else lines.setAttr(el, step);
    });
    expect(main.isEqualNode(wanted.main)).toBe(true);
    // Something to take back exactly when something is different
    expect(edits.views()).toHaveLength(el.outerHTML === html ? 0 : 1);
    edits.clear();
    expect(main.innerHTML).toBe(html);
    expect(main.firstElementChild).toBe(el);
    expect(el.firstChild).toBe(text);
  },
});
