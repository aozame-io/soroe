/**
 * The export addon's vector pictures, part three: images, inline SVG, canvases and form fields, whose
 * content is not their children (tests/exportPage.ts).
 */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import type { toVector as ToVector } from '../../../src/addons/export/vector';
import { find, look, page, place, root } from '../../exportPage';

let toVector: typeof ToVector;
beforeAll(async () => {
  ({ toVector } = await import('../../../src/addons/export/vector'));
});
afterEach(() => {
  root().innerHTML = '';
});

const FONT = 'font-family="Inter, sans-serif" font-size="16" fill="#000000" xml:space="preserve"';

async function picture(): Promise<{ defs: string; body: string; skipped: string[] }> {
  const { svg, skipped } = await toVector({ x: 0, y: 0, w: 200, h: 100 });
  const inner = svg.slice(svg.indexOf('>') + 1, -'</svg>'.length);
  const defs = /^<defs>(?<defs>.*?)<\/defs>/su.exec(inner)?.groups?.['defs'] ?? '';
  return { defs, body: inner.replace(/^<defs>.*?<\/defs>/su, ''), skipped };
}

const bodyOf = async (): Promise<string> => {
  const { body } = await picture();
  return body;
};
const skippedOf = async (): Promise<string[]> => {
  const { skipped } = await picture();
  return skipped;
};

const DATA = 'data:image/png;base64,AAAA';

test('an image fills the inside of its box as object-fit says, and is cut to round corners', async () => {
  const { a, b, c } = page(
    `<img id="a" src="${DATA}"><img id="b" src="${DATA}"><img id="c" src="${DATA}"><img id="d">`,
    'a',
    'b',
    'c',
    'd',
  );
  place(a, [0, 0, 50, 40]);
  look(a, {
    borderLeftWidth: '2px',
    paddingLeft: '3px',
    borderTopWidth: '2px',
    paddingBottom: '8px',
  });
  place(b, [50, 0, 40, 40]);
  look(b, { objectFit: 'cover', borderTopLeftRadius: '20px' });
  place(c, [100, 0, 40, 40]);
  look(c, { objectFit: 'none' });
  expect(await picture()).toEqual({
    defs: '<clipPath id="s1"><path d="M70 0L90 0L90 0L90 40L90 40L50 40L50 40L50 20A20 20 0 0 1 70 0Z"/></clipPath>',
    body:
      `<image x="5" y="2" width="45" height="30" preserveAspectRatio="none" href="${DATA}"/>` +
      `<g clip-path="url(#s1)"><image x="50" y="0" width="40" height="40" preserveAspectRatio="xMidYMid slice" href="${DATA}"/></g>` +
      `<image x="100" y="0" width="40" height="40" preserveAspectRatio="xMidYMid meet" href="${DATA}"/>`,
    skipped: ['Images that are not scaled to their box'],
  });
});

test('an inline SVG keeps its shapes, with the colors CSS gave them written on them', async () => {
  const { a } = page(
    '<svg id="a" class="icon" viewBox="0 0 16 16"><path class="x" style="color:red" d="M0 0h16"/><g id="g"><circle r="2"/></g><rect id="gone"/><text>x</text></svg>',
    'a',
  );
  place(a, [10, 20, 16, 16]);
  look(a, { fill: 'none', stroke: 'rgb(0, 0, 0)' });
  look(find(a, 'path'), {
    fill: 'rgba(255, 0, 0, 0.5)',
    fillOpacity: '0.5',
    stroke: 'url("#grad")',
    strokeWidth: '2px',
  });
  look(find(a, '#g'), { fill: 'rgb(0, 0, 255)' });
  look(find(a, 'circle'), { fill: 'rgb(0, 0, 255)' });
  look(find(a, '#gone'), { display: 'none' });
  look(find(a, 'text'), { opacity: '0.5', textAnchor: 'middle' });
  expect(await bodyOf()).toBe(
    '<svg xmlns="http://www.w3.org/2000/svg" id="a" viewBox="0 0 16 16" fill="none" stroke="#000000" x="10" y="20" width="16" height="16" overflow="visible">' +
      '<path d="M0 0h16" fill="#ff0000" fill-opacity="0.25" stroke="url(#grad)" stroke-width="2px"/>' +
      '<g id="g" fill="#0000ff" stroke="none"><circle r="2" fill="#0000ff" stroke="none"/></g>' +
      '<text fill="#000000" stroke="none" font-family="Inter, sans-serif" font-size="16px" font-weight="400" text-anchor="middle" opacity="0.5">x</text></svg>',
  );
});

test('what a <use> points at elsewhere on the page comes along', async () => {
  const { a } = page(
    '<svg hidden><symbol id="star"><path d="M1 1"/></symbol></svg>' +
      '<svg id="a"><use href="#star"/><use href="#mine"/><use/><path id="mine" d="M2 2"/></svg>',
    'a',
  );
  look(find(root(), 'svg'), { display: 'none' });
  look(a, { overflow: 'hidden' });
  place(a, [0, 0, 16, 16]);
  const paint = 'fill="#000000" stroke="none"';
  expect(await bodyOf()).toBe(
    `<svg xmlns="http://www.w3.org/2000/svg" id="a" ${paint} x="0" y="0" width="16" height="16">` +
      `<defs><symbol id="star" ${paint}><path d="M1 1" ${paint}/></symbol></defs>` +
      `<use href="#star" ${paint}/><use href="#mine" ${paint}/><use ${paint}/><path id="mine" d="M2 2" ${paint}/></svg>`,
  );
});

test('a canvas is the picture it holds; one that may not be read is left out', async () => {
  const { a, b } = page('<canvas id="a"></canvas><canvas id="b"></canvas>', 'a', 'b');
  place(a, [0, 0, 30, 20]);
  Object.assign(b, {
    toDataURL: () => {
      throw new DOMException('tainted', 'SecurityError');
    },
  });
  expect(await picture()).toEqual({
    defs: '',
    body: `<image x="0" y="0" width="30" height="20" preserveAspectRatio="none" href="${DATA}"/>`,
    skipped: ['A canvas with pictures from another site'],
  });
});

test('fields show what they hold: a value, dots for a password, the placeholder in its own color', async () => {
  const els = page(
    '<input id="text" value="Ada"><input id="secret" type="password" value="abc">' +
      '<input id="empty" placeholder="Name"><input id="go" type="submit" value="Send">' +
      '<select id="pick"><option>One</option><option selected>Two</option></select>',

    ...(['text', 'secret', 'empty', 'go', 'pick'] as const),
  );
  place(els.text, [0, 0, 100, 24]);
  look(els.text, { paddingLeft: '4px', borderLeftWidth: '1px' });
  place(els.secret, [0, 30, 100, 24]);
  place(els.empty, [0, 60, 100, 24]);
  look(els.empty, { color: 'rgb(117, 117, 117)' }, '::placeholder');
  place(els.go, [100, 0, 60, 24]);
  place(els.pick, [100, 30, 60, 24]);
  // In the middle of 24: the baseline is at 12 + (10 − 3) / 2
  expect(await bodyOf()).toBe(
    `<text x="5" y="15.5" ${FONT}>Ada</text>` +
      `<text x="0" y="45.5" ${FONT}>•••</text>` +
      `<text x="0" y="75.5" ${FONT.replace('#000000', '#757575')}>Name</text>` +
      `<text x="130" y="15.5" text-anchor="middle" ${FONT}>Send</text>` +
      `<text x="100" y="45.5" ${FONT}>Two</text>`,
  );
});

test('a text area keeps its own line breaks, and says when the box would add more', async () => {
  const { a } = page('<textarea id="a"></textarea>', 'a');
  (a as HTMLTextAreaElement).value = 'one\ntwo';
  place(a, [0, 0, 100, 60]);
  expect(await picture()).toEqual({
    defs: '',
    body: `<text x="0" y="13.5" ${FONT}>one</text><text x="0" y="33.5" ${FONT}>two</text>`,
    skipped: [],
  });
  (a as HTMLTextAreaElement).value = 'a line much longer than the box is wide';
  expect(await skippedOf()).toEqual(['Line breaks that a text area adds']);
});

test('checkboxes and radio buttons are drawn as browsers draw them, unless the page draws its own', async () => {
  const { off, on, radio, picked, own } = page(
    '<input id="off" type="checkbox"><input id="on" type="checkbox" checked>' +
      '<input id="radio" type="radio"><input id="picked" type="radio" checked><input id="own" type="checkbox" checked>',
    'off',
    'on',
    'radio',
    'picked',
    'own',
  );
  place(off, [0, 0, 12, 12]);
  place(on, [20, 0, 12, 12]);
  look(on, { accentColor: 'rgb(255, 0, 0)' });
  place(radio, [40, 0, 12, 12]);
  place(picked, [60, 0, 12, 12]);
  look(own, { appearance: 'none' });
  expect(await bodyOf()).toBe(
    '<rect x="0.5" y="0.5" width="11" height="11" rx="2" fill="none" stroke="#767676" stroke-width="1"/>' +
      '<rect x="20.5" y="0.5" width="11" height="11" rx="2" fill="#ff0000"/>' +
      '<path d="M23 6L25.1 8.4L29.3 3.6" fill="none" stroke="#ffffff" stroke-width="1.8"/>' +
      '<circle cx="46" cy="6" r="5.5" fill="none" stroke="#767676" stroke-width="1"/>' +
      '<circle cx="66" cy="6" r="5.5" fill="none" stroke="#0075ff" stroke-width="1"/>' +
      '<circle cx="66" cy="6" r="3" fill="#0075ff"/>',
  );
});

test('fields that only the browser can draw, frames and videos are left out, and named', async () => {
  page('<input type="range"><embed><video></video>');
  expect(await picture()).toEqual({
    defs: '',
    body: '',
    skipped: ['Fields that the browser draws itself', 'Frames, videos and plug-ins'],
  });
});

test('a shadow tree is drawn in place of the element’s own children, with the slots filled', async () => {
  const { a } = page('<div id="a"><b>light</b></div>', 'a');
  const shadow = a.attachShadow({ mode: 'open' });
  shadow.innerHTML = '<i>in </i><slot></slot><slot name="none">fallback</slot>';
  for (const el of shadow.querySelectorAll('slot')) look(el, { display: 'contents' });
  expect(await bodyOf()).toBe(
    ['in', 'light', 'fallback'].map((t) => `<text x="0" y="10" ${FONT}>${t}</text>`).join(''),
  );
});
