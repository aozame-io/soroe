/** What is on one line on the page stays so in a picture, where Safari sets text a hair wider. */
import { beforeAll, expect, test } from 'bun:test';

import { oneLine } from '../../../packages/ui/picture/oneLine';
import { setupDom } from '../../dom';

setupDom();

type Row = { top: number; bottom: number; width: number };
const row = (top: number, height = 20, width = 40): Row => ({ top, bottom: top + height, width });
/** Where the browser put what is in each element, by its id. */
const ROWS: Record<string, Row[]> = {
  value: [row(0)],
  mixed: [row(0, 20), row(4, 12), row(0, 20)],
  code: [row(0)],
  wrapped: [row(0), row(20)],
  bold: [row(20)],
  marked: [row(0), { ...row(60), width: 0 }],
  unseen: [],
};
const PAGE = `<div id="page"> <span id="value">62 of 100</span>
  <p id="mixed">One <small>two</small> three</p><pre id="code">a  b</pre>
  <p id="wrapped">A text that <b id="bold">goes on</b></p>
  <i id="marked">One line</i><i id="unseen">none</i></div>`;

beforeAll(() => {
  document.createRange = () => {
    let id = '';
    return {
      selectNodeContents: (el: Element) => {
        ({ id } = el);
      },
      getClientRects: () => ROWS[id] ?? [row(4, 12)],
    } as unknown as Range;
  };
});

/** What modern-screenshot does with the hooks: asks for each node in order, then hands over its copy. */
function copied(change: (copy: Element) => void = () => undefined): Record<string, string> {
  document.body.innerHTML = PAGE;
  const code = document.querySelector<HTMLElement>('#code');
  code?.style.setProperty('white-space', 'pre-wrap');
  const from = document.querySelector('#page');
  if (from === null) throw new Error('no page');
  const { filter, onCloneNode } = oneLine();
  const nodes = document.createTreeWalker(from, NodeFilter.SHOW_ALL);
  // oxlint-disable-next-line no-restricted-syntax -- a TreeWalker is read node by node
  while (nodes.nextNode()) expect(filter(nodes.currentNode)).toBe(true);
  const copy = from.cloneNode(true) as Element;
  change(copy);
  onCloneNode(copy);
  return Object.fromEntries(
    [...copy.querySelectorAll<HTMLElement>('[id]')].map((el) => [el.id, el.style.whiteSpace]),
  );
}

const KEPT = {
  value: 'nowrap',
  mixed: 'nowrap',
  code: 'pre',
  wrapped: '',
  bold: 'nowrap',
  marked: 'nowrap',
  unseen: '',
};

test('what is on one line breaks nowhere, and what goes over several lines still may', () => {
  expect(copied()).toEqual(KEPT);
  // The page itself is left as it is
  expect(document.querySelector<HTMLElement>('#value')?.style.whiteSpace).toBe('');
});

test('text that only the copy has is passed over', () => {
  const change = (copy: Element): void => copy.prepend('Written by the library');
  expect(copied(change)).toEqual(KEPT);
});
