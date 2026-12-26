/**
 * The export addon's vector pictures, part two: what CSS paints on a box besides a flat color, the
 * elements whose content is not their children, list markers and pseudo-elements (tests/exportPage.ts).
 */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import type { vector as Vector } from '../../../src/addons/export/capture';
import { urlOf } from '../../dom';
import { find, look, page, place, root } from '../../exportPage';

let vector: typeof Vector;
beforeAll(async () => {
  ({ vector } = await import('../../../src/addons/export/capture'));
});
const realFetch = globalThis.fetch;
afterEach(() => {
  root().innerHTML = '';
  globalThis.fetch = realFetch;
});

const AREA = { x: 0, y: 0, w: 200, h: 100 };
const FONT = 'font-family="Inter, sans-serif" font-size="16" fill="#000000" xml:space="preserve"';

async function picture(): Promise<{ defs: string; body: string; skipped: string[] }> {
  const { svg, skipped } = await vector(AREA);
  const inner = svg.slice(svg.indexOf('>') + 1, -'</svg>'.length);
  const defs = /^<defs>(?<defs>.*?)<\/defs>/su.exec(inner)?.groups?.['defs'] ?? '';
  return { defs, body: inner.replace(/^<defs>.*?<\/defs>/su, ''), skipped };
}

const defsOf = async (): Promise<string> => {
  const { defs } = await picture();
  return defs;
};
const bodyOf = async (): Promise<string> => {
  const { body } = await picture();
  return body;
};

const one = (
  html: string,
  box: [number, number, number, number] = [10, 10, 100, 40],
): HTMLElement => {
  const { a } = page(html, 'a');
  return place(a, box);
};

test('shadows: the last one lowest, moved, grown by its spread and blurred by half its blur radius', async () => {
  look(one('<div id="a"></div>'), {
    boxShadow:
      'rgba(0, 0, 0, 0.2) 0px 2px 8px 0px, rgb(255, 0, 0) 1px 1px 0px 2px, rgb(0, 0, 0) 0px 0px 4px 0px inset',
  });
  expect(await picture()).toEqual({
    defs: '<filter id="s1" filterUnits="userSpaceOnUse" x="-6" y="-4" width="132" height="72"><feGaussianBlur stdDeviation="4"/></filter>',
    body:
      '<rect x="9" y="9" width="104" height="44" fill="#ff0000"/>' +
      '<rect x="10" y="12" width="100" height="40" fill="#000000" fill-opacity="0.2" filter="url(#s1)"/>',
    skipped: ['Inset shadows'],
  });
});

test('a linear gradient runs along the line CSS gives it, through the middle of the box', async () => {
  const a = one('<div id="a"></div>', [0, 0, 100, 40]);
  // Top to bottom when no direction is given; stops without a place are spread evenly
  look(a, {
    backgroundImage: 'linear-gradient(rgb(255, 0, 0), rgba(0, 0, 255, 0.5), rgb(0, 255, 0))',
  });
  expect(await picture()).toEqual({
    defs:
      '<linearGradient id="s1" gradientUnits="userSpaceOnUse" x1="50" y1="0" x2="50" y2="40">' +
      '<stop offset="0" stop-color="#ff0000"/><stop offset="0.5" stop-color="#0000ff" stop-opacity="0.5"/><stop offset="1" stop-color="#00ff00"/></linearGradient>',
    body: '<rect x="0" y="0" width="100" height="40" fill="url(#s1)"/>',
    skipped: [],
  });
  look(a, {
    backgroundImage: 'linear-gradient(to right, rgb(0, 0, 0) 10%, rgb(255, 255, 255) 50px)',
  });
  expect(await defsOf()).toBe(
    '<linearGradient id="s1" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="100" y2="20">' +
      '<stop offset="0.1" stop-color="#000000"/><stop offset="0.5" stop-color="#ffffff"/></linearGradient>',
  );
});

test('gradient angles: degrees, turns, radians, gradians and corners all name the same lines', async () => {
  const a = one('<div id="a"></div>', [0, 0, 100, 100]);
  const line = async (direction: string): Promise<string> => {
    look(a, { backgroundImage: `linear-gradient(${direction}, rgb(0, 0, 0), rgb(255, 255, 255))` });
    return /x1="[^>]*y2="[^"]*"/u.exec(await defsOf())?.[0] ?? '';
  };
  const up = 'x1="50" y1="100" x2="50" y2="0"';
  const diagonal = 'x1="0" y1="100" x2="100" y2="0"';
  expect(await line('0deg')).toBe(up);
  expect(await line('to top')).toBe(up);
  expect(await line('1turn')).toBe(up);
  expect(await line('400grad')).toBe(up);
  expect(await line('to left')).toBe('x1="100" y1="50" x2="0" y2="50"');
  // In a square, a corner is at 45 degrees
  expect(await line('45deg')).toBe(diagonal);
  expect(await line('to top right')).toBe(diagonal);
  expect(await line(`${String(Math.PI / 4)}rad`)).toBe(diagonal);
  expect(await line('to bottom right')).toBe('x1="0" y1="0" x2="100" y2="100"');
  expect(await line('to bottom left')).toBe('x1="100" y1="0" x2="0" y2="100"');
  expect(await line('to top left')).toBe('x1="100" y1="100" x2="0" y2="0"');
});

test('a background that cannot be told in SVG is left out, and named', async () => {
  const a = one('<div id="a"></div>');
  const skippedFor = async (
    backgroundImage: string,
    backgroundSize = 'auto',
  ): Promise<string[]> => {
    look(a, { backgroundImage, backgroundSize });
    const { body, skipped } = await picture();
    expect(body).toBe('');
    return skipped;
  };
  expect(await skippedFor('radial-gradient(rgb(0, 0, 0), rgb(1, 1, 1))')).toEqual([
    'Some gradients',
  ]);
  expect(await skippedFor('linear-gradient(rgb(0, 0, 0) 10% 20%, rgb(1, 1, 1))')).toEqual([
    'Some gradients',
  ]);
  expect(await skippedFor('linear-gradient(rgb(0, 0, 0), 30%, rgb(1, 1, 1))')).toEqual([
    'Some gradients',
  ]);
  expect(await skippedFor('url("https://example.test/tile.png")')).toEqual([
    'Background images that repeat',
  ]);
});

test('a background image that fills its box is put in as data, cut to the box', async () => {
  const fn = async (input: string | URL | Request): Promise<Response> =>
    urlOf(input) === 'https://example.test/a.png'
      ? new Response(new Blob(['png'], { type: 'image/png' }))
      : new Response('', { status: 404 });
  globalThis.fetch = Object.assign(fn, { preconnect: () => undefined });
  const a = one('<div id="a"></div>');
  look(a, {
    backgroundImage: 'url("https://example.test/a.png"), url("https://example.test/gone.png")',
    backgroundSize: 'cover, contain',
  });
  const box = 'x="10" y="10" width="100" height="40"';
  expect(await picture()).toEqual({
    defs: `<clipPath id="s1"><rect ${box}/></clipPath><clipPath id="s2"><rect ${box}/></clipPath>`,
    body:
      `<image ${box} preserveAspectRatio="xMidYMid meet" clip-path="url(#s1)" href="https://example.test/gone.png"/>` +
      `<image ${box} preserveAspectRatio="xMidYMid slice" clip-path="url(#s2)" href="data:image/png;base64,cG5n"/>`,
    skipped: ['Images that could not be read'],
  });
});

const sides = (style: Record<'Top' | 'Right' | 'Bottom' | 'Left', [string, string, string]>) =>
  Object.fromEntries(
    Object.entries(style).flatMap(([side, [width, kind, color]]) => [
      [`border${side}Width`, width],
      [`border${side}Style`, kind],
      [`border${side}Color`, color],
    ]),
  );

test('borders of one width and several colors follow the round corners, each side to the corners’ middles', async () => {
  const a = one('<div id="a"></div>', [0, 0, 20, 20]);
  const red: [string, string, string] = ['2px', 'solid', 'rgb(255, 0, 0)'];
  const blue: [string, string, string] = ['2px', 'solid', 'rgb(0, 0, 255)'];
  look(
    a,
    sides({ Top: blue, Right: red, Bottom: red, Left: ['2px', 'solid', 'rgba(0, 0, 0, 0)'] }),
  );
  const line = (d: string, color: string): string =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="2"/>`;
  // Square corners: the middle of a corner is the corner
  expect(await bodyOf()).toBe(
    line('M1 1L1 1L19 1L19 1', '#0000ff') +
      line('M19 1L19 1L19 19L19 19', '#ff0000') +
      line('M19 19L19 19L1 19L1 19', '#ff0000'),
  );
  // A circle of radius 10: the line runs at radius 9, and 9 × (1 − √½) = 2.64 from the box's edge
  ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].forEach((corner) => {
    look(a, { [`border${corner}Radius`]: '50%' });
  });
  expect(await bodyOf()).toStartWith(
    line('M3.64 3.64A9 9 0 0 1 10 1L10 1A9 9 0 0 1 16.36 3.64', '#0000ff'),
  );
});

test('borders of several widths are strips; dashes and dots keep their rhythm; an outline lies outside', async () => {
  const a = one('<div id="a"></div>', [0, 0, 20, 20]);
  const black = 'rgb(0, 0, 0)';
  look(
    a,
    sides({
      Top: ['4px', 'solid', black],
      Right: ['0px', 'none', black],
      Bottom: ['1px', 'solid', black],
      Left: ['3px', 'hidden', black],
    }),
  );
  expect(await bodyOf()).toBe(
    '<rect x="0" y="0" width="20" height="4" fill="#000000"/><rect x="0" y="19" width="20" height="1" fill="#000000"/>',
  );
  const dashed: [string, string, string] = ['2px', 'dashed', black];
  look(a, { ...sides({ Top: dashed, Right: dashed, Bottom: dashed, Left: dashed }) });
  look(a, {
    outlineStyle: 'dotted',
    outlineWidth: '2px',
    outlineOffset: '1px',
    outlineColor: 'rgb(255, 0, 0)',
  });
  expect(await bodyOf()).toBe(
    '<rect x="1" y="1" width="18" height="18" fill="none" stroke="#000000" stroke-width="2" stroke-dasharray="6 4"/>' +
      '<rect x="-2" y="-2" width="24" height="24" fill="none" stroke="#ff0000" stroke-width="2" stroke-dasharray="0 4" stroke-linecap="round"/>',
  );
});

test('a button that no style sheet touched gets the thin gray line browsers give it', async () => {
  const a = one('<button id="a"></button>', [0, 0, 40, 20]);
  const outset: [string, string, string] = ['2px', 'outset', 'rgb(0, 0, 0)'];
  look(a, sides({ Top: outset, Right: outset, Bottom: outset, Left: outset }));
  expect(await bodyOf()).toBe(
    '<rect x="0.5" y="0.5" width="39" height="19" rx="2.5" ry="2.5" fill="none" stroke="#767676" stroke-width="1"/>',
  );
});

test('list markers: bullets and numbers before the box, the triangle of a summary before its text', async () => {
  const els = page(
    '<ul><li id="dot"></li></ul><ol start="3"><li></li><li id="num"></li></ol>' +
      '<details open><summary id="sum"><span id="label">More</span></summary></details><li id="odd"></li>',

    ...(['dot', 'num', 'sum', 'label', 'odd'] as const),
  );
  (['dot', 'num', 'sum', 'odd'] as const).forEach((id) => {
    look(els[id], { display: 'list-item' });
  });
  place(els.dot, [40, 0, 100, 20]);
  place(els.num, [40, 20, 100, 20]);
  look(els.num, { listStyleType: 'decimal' });
  look(els.sum, { listStyleType: 'disclosure-open', listStylePosition: 'inside' });
  place(els.label, [60, 40, 40, 13]);
  look(els.odd, { listStyleType: 'hiragana' });
  // The baseline is in the middle of the 20 high line: 10 + (10 − 3) / 2
  expect(await picture()).toEqual({
    defs: '',
    body:
      `<text x="33.6" y="13.5" text-anchor="end" ${FONT}>•</text>` +
      `<text x="33.6" y="33.5" text-anchor="end" ${FONT}>4.</text>` +
      `<text x="55.2" y="50" text-anchor="end" ${FONT}>▾</text>` +
      `<text x="60" y="50" ${FONT}>More</text>`,
    skipped: ['Some list markers'],
  });
});

test('::before and ::after are drawn as elements with their text, and the page is as it was afterwards', async () => {
  const a = one('<p id="a"><b id="b">x</b></p>');
  const b = find(a, 'b');
  look(a, { content: '"« \\"" "q"', display: 'inline', color: 'rgb(255, 0, 0)' }, '::before');
  look(
    b,
    { content: 'counter(item)', display: 'block', backgroundColor: 'rgb(0, 0, 255)' },
    '::after',
  );
  look(a, { content: '""', display: 'none' }, '::after');
  const before = a.outerHTML;
  const sheets = document.adoptedStyleSheets.length;
  const { body } = await picture();
  // The stand-ins have the pseudo-elements' styles written on them, which the test page does not read back:
  // their text is there, in the place of a first and of a last child
  expect(body).toBe(
    `<text x="0" y="10" ${FONT}>« &quot;q</text><text x="0" y="10" ${FONT}>x</text>`,
  );
  expect(a.outerHTML).toBe(before);
  expect(document.adoptedStyleSheets).toHaveLength(sheets);
});

test('what a picture of shapes cannot hold is named: turned boxes, text shadows, vertical text', async () => {
  const { a, b, c, d } = page(
    '<p id="a">a</p><p id="b">b</p><p id="c">c</p><p id="d">d</p>',
    'a',
    'b',
    'c',
    'd',
  );
  look(a, { transform: 'matrix(0, 1, -1, 0, 0, 0)' });
  look(b, { transform: 'matrix(2, 0, 0, 2, 10, 10)', textShadow: 'rgb(0, 0, 0) 1px 1px 0px' });
  look(c, { writingMode: 'vertical-rl' });
  look(d, { transform: 'matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)' });
  const { body, skipped } = await picture();
  expect(body).toBe(['a', 'b', 'd'].map((t) => `<text x="0" y="10" ${FONT}>${t}</text>`).join(''));
  expect(skipped).toEqual(['Rotated and skewed elements', 'Text shadows', 'Vertical text']);
});
